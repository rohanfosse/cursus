/** Routes API Signets de messages. */
const router    = require('express').Router()
const { z }     = require('zod')
const queries   = require('../db/index')
const { getMessageForAccess, canAccessMessage } = require('../utils/access')
const { validate } = require('../middleware/validate')
const wrap      = require('../utils/wrap')
const { ForbiddenError, NotFoundError } = require('../utils/errors')

// ── Schemas ─────────────────────────────────────────────────────────────────
const addSchema = z.object({
  messageId: z.number().int().positive('messageId invalide'),
  note:      z.string().max(500, 'Note trop longue (max 500 caractères)').nullable().optional(),
})

const importSchema = z.object({
  messageIds: z.array(z.number().int().positive()).max(500, 'Trop de signets (max 500)'),
})

// ── Access control ──────────────────────────────────────────────────────────
/**
 * Verifie que le user peut bookmarker ce message, c'est-a-dire le lire :
 * meme regle que la lecture (utils/access) — canal de sa promo, canal prive
 * dont il est membre, DM dont il est participant.
 */
function assertMessageAccess(user, messageId) {
  const msg = getMessageForAccess(messageId)
  if (!msg) throw new NotFoundError('Message introuvable.')
  if (!canAccessMessage(user, msg)) throw new ForbiddenError('Accès non autorisé à ce message.')
  return msg
}

// ── Routes ──────────────────────────────────────────────────────────────────
// GET /api/bookmarks?before=&limit=
router.get('/', wrap((req) => {
  const limit = req.query.limit ? Number(req.query.limit) : undefined
  const before = req.query.before ? Number(req.query.before) : null
  return queries.listBookmarks({ userId: req.user.id, beforeId: before, limit })
}))

// GET /api/bookmarks/ids  — liste legere pour initialisation du store client
router.get('/ids', wrap((req) => ({
  ids: queries.listBookmarkIds(req.user.id),
  count: queries.countBookmarks(req.user.id),
})))

// POST /api/bookmarks  body: { messageId, note? }
router.post('/', validate(addSchema), wrap((req) => {
  assertMessageAccess(req.user, req.body.messageId)
  return queries.addBookmark({
    userId:    req.user.id,
    userType:  req.user.type,
    messageId: req.body.messageId,
    note:      req.body.note ?? null,
  })
}))

// DELETE /api/bookmarks/:messageId
router.delete('/:messageId', wrap((req) => {
  const messageId = Number(req.params.messageId)
  if (!Number.isInteger(messageId) || messageId <= 0) {
    throw new Error('messageId invalide')
  }
  return queries.removeBookmark({ userId: req.user.id, messageId })
}))

// POST /api/bookmarks/import  body: { messageIds: [] }
// Migration one-shot du localStorage vers le serveur. Les IDs inaccessibles
// ou deja bookmarkes sont silencieusement ignores (INSERT OR IGNORE).
router.post('/import', validate(importSchema), wrap((req) => {
  // Meme controle d'acces que POST /api/bookmarks, message par message :
  // sans ce filtre, importer un id puis lister ses signets permettait de
  // lire n'importe quel message (autres promos, DM).
  const accessible = req.body.messageIds.filter((messageId) => {
    try {
      assertMessageAccess(req.user, messageId)
      return true
    } catch {
      return false
    }
  })
  return queries.importBookmarks({
    userId:     req.user.id,
    userType:   req.user.type,
    messageIds: accessible,
  })
}))

module.exports = router
