// ─── Routes exam-events ──────────────────────────────────────────────────────
// Endpoint qui recoit la timeline des comportements pendant un examen
// surveille (focus_loss, paste_blocked, heartbeat, ...). Cf. model
// db/models/examEvents et table exam_events (migration v95).
//
// Securite :
//   - L'utilisateur authentifie est force comme student_id (un eleve ne
//     peut pas attribuer ses events a un autre).
//   - On verifie que travail_id existe et que exam_mode = 1 ; sinon refus
//     (evite que ces events polluent un devoir normal).
//   - requirePromo : l'eleve doit appartenir a la promo du travail.

const router  = require('express').Router()
const { z }   = require('zod')
const queries = require('../db/index')
const { getDb } = require('../db/connection')
const { validate } = require('../middleware/validate')
const wrap         = require('../utils/wrap')
const { AppError, NotFoundError } = require('../utils/errors')
const { requirePromo, requirePromoAdmin } = require('../middleware/authorize')

// Seul l'eleve qui passe l'examen ecrit ses evenements. Un compte enseignant
// porte un id negatif : sans cette garde, l'insertion echouait sur la cle
// etrangere student_id (500) au lieu d'un refus net.
function requireStudent(req, res, next) {
  if (req.user?.type !== 'student') {
    return res.status(403).json({ ok: false, error: 'Réservé aux étudiants.' })
  }
  next()
}

const eventSchema = z.object({
  travailId: z.number().int().positive(),
  type:      z.enum([
    'exam_start', 'exam_submit', 'exam_timeout',
    'focus_loss', 'paste_blocked', 'heartbeat', 'crash_recovered',
  ]),
  ts:        z.number().int().nonnegative().optional(),
  payload:   z.unknown().optional(),
})

function recordEvent(req) {
  const { travailId, type, ts, payload } = req.body
  const travail = queries.getTravailById(travailId)
  if (!travail) {
    throw new NotFoundError('Devoir introuvable.')
  }
  if (!travail.exam_mode) {
    throw new AppError('Devoir non marqué comme examen surveillé.', 400)
  }
  const studentId = req.user?.id
  if (!studentId) {
    throw new AppError('Utilisateur non authentifié.', 401)
  }
  queries.addExamEvent({
    travailId,
    studentId,
    type,
    ts: ts ?? Date.now(),
    payload: payload ?? null,
  })
  return { ok: true }
}

// Le travail dicte la promo : on lookup directement (le middleware existant
// promoFromTravail ne lit que req.params, pas req.body).
function promoFromBodyTravail(req) {
  const travailId = Number(req.body?.travailId)
  if (!travailId) return null
  const t = getDb().prepare('SELECT promo_id FROM travaux WHERE id = ?').get(travailId)
  return t?.promo_id ?? null
}

router.post('/',
  requireStudent,
  validate(eventSchema),
  requirePromo(promoFromBodyTravail),
  wrap(recordEvent),
)

// ── Lecture cote prof (post-mortem) ──────────────────────────────────────
// Restreint aux enseignants responsables de la promo du travail (et aux
// admins). requirePromo laissait passer tout compte non etudiant : n'importe
// quel enseignant lisait les evenements d'examen de n'importe quelle promo.

function promoFromQueryTravail(req) {
  const travailId = Number(req.query?.travailId)
  if (!travailId) return null
  const t = getDb().prepare('SELECT promo_id FROM travaux WHERE id = ?').get(travailId)
  return t?.promo_id ?? null
}

function readEvents(req) {
  const travailId = Number(req.query.travailId)
  const studentId = req.query.studentId ? Number(req.query.studentId) : null
  return queries.getExamEvents(travailId, studentId)
}

function readSummary(req) {
  const travailId = Number(req.query.travailId)
  return queries.getExamEventSummary(travailId)
}

router.get('/',
  requirePromoAdmin(promoFromQueryTravail),
  wrap(readEvents),
)

router.get('/summary',
  requirePromoAdmin(promoFromQueryTravail),
  wrap(readSummary),
)

module.exports = router
