/** Routes API Kanban — cartes de suivi par travail/groupe. */
const router  = require('express').Router()
const { z }   = require('zod')
const queries = require('../db/index')
const { validate } = require('../middleware/validate')
const wrap    = require('../utils/wrap')
const { requirePromo, promoFromTravail } = require('../middleware/authorize')

/** Lookup : kanban card id → promo_id (via travail) */
function promoFromCard(req) {
  const { getDb } = require('../db/connection')
  const cardId = Number(req.params.id)
  if (!cardId) return null
  const card = getDb().prepare('SELECT k.travail_id FROM kanban_cards k WHERE k.id = ?').get(cardId)
  if (!card) return null
  const t = getDb().prepare('SELECT promo_id FROM travaux WHERE id = ?').get(card.travail_id)
  return t?.promo_id ?? null
}

/**
 * Un etudiant n'accede qu'au tableau de son groupe : membre du groupe du
 * travail (group_members) ou de son affectation propre au travail
 * (travail_group_members). L'equipe pedagogique passe.
 */
function isGroupMember(studentId, travailId, groupId) {
  const { getDb } = require('../db/connection')
  return !!getDb().prepare(`
    SELECT 1 FROM travaux t
    WHERE t.id = ? AND (
      (t.group_id = ? AND EXISTS (SELECT 1 FROM group_members WHERE group_id = ? AND student_id = ?))
      OR EXISTS (SELECT 1 FROM travail_group_members
                 WHERE travail_id = t.id AND group_id = ? AND student_id = ?)
    )
  `).get(travailId, groupId, groupId, studentId, groupId, studentId)
}

function forbidden(res) {
  return res.status(403).json({ ok: false, error: 'Accès réservé aux membres du groupe.' })
}

function requireBoardMember(req, res, next) {
  if (req.user?.type !== 'student') return next()
  if (!isGroupMember(req.user.id, Number(req.params.travailId), Number(req.params.groupId))) return forbidden(res)
  next()
}

function requireCardMember(req, res, next) {
  if (req.user?.type !== 'student') return next()
  const { getDb } = require('../db/connection')
  const card = getDb().prepare('SELECT travail_id, group_id FROM kanban_cards WHERE id = ?').get(Number(req.params.id))
  if (card && !isGroupMember(req.user.id, card.travail_id, card.group_id)) return forbidden(res)
  next()
}

const createCardSchema = z.object({
  title:       z.string().min(1, 'Titre requis').max(200),
  description: z.string().max(2000).optional().default(''),
})

const updateCardSchema = z.object({
  title:       z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  position:    z.number().int().min(0).optional(),
  status:      z.enum(['todo', 'doing', 'blocked', 'done']).optional(),
})

// GET /travaux/:travailId/groups/:groupId
router.get('/travaux/:travailId/groups/:groupId', requirePromo(promoFromTravail), requireBoardMember, wrap((req) => {
  return queries.getKanbanCards(Number(req.params.travailId), Number(req.params.groupId))
}))

// POST /travaux/:travailId/groups/:groupId
router.post('/travaux/:travailId/groups/:groupId', requirePromo(promoFromTravail), requireBoardMember, validate(createCardSchema), wrap((req) => {
  return queries.createKanbanCard({
    travailId:   Number(req.params.travailId),
    groupId:     Number(req.params.groupId),
    title:       req.body.title,
    description: req.body.description,
    createdBy:   req.user?.name ?? '',
  })
}))

// PATCH /cards/:id
router.patch('/cards/:id', requirePromo(promoFromCard), requireCardMember, validate(updateCardSchema), wrap((req) => {
  const { title, description, position, status } = req.body
  if (status !== undefined) {
    return queries.moveKanbanCard(Number(req.params.id), status, position ?? 0)
  }
  return queries.updateKanbanCard(Number(req.params.id), { title, description, position })
}))

// DELETE /cards/:id
router.delete('/cards/:id', requirePromo(promoFromCard), requireCardMember, wrap((req) => {
  queries.deleteKanbanCard(Number(req.params.id))
  return null
}))

module.exports = router
