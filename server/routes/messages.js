// ─── Routes messages ─────────────────────────────────────────────────────────
const router    = require('express').Router()
const { z }     = require('zod')
const rateLimit = require('express-rate-limit')
const queries   = require('../db/index')
const { validate } = require('../middleware/validate')
const wrap         = require('../utils/wrap')
const { ForbiddenError, NotFoundError } = require('../utils/errors')
const { requireRole, requireChannelAccess, requireMessageOwner, requireDmParticipant } = require('../middleware/authorize')
const { getChannel, channelRooms, getMessageForAccess, canAccessMessage } = require('../utils/access')

// ── Rate limiter spécifique messages : 30 msg/min par utilisateur ───────────
const messageLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  keyGenerator: (req) => `msg:${req.user?.id ?? 'anon'}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Trop de messages envoyés. Réessayez dans une minute.' },
  validate: { xForwardedForHeader: false },
})

// ── Schémas de validation ─────────────────────────────────────────────────────
const sendMessageSchema = z.object({
  channelId:   z.number().int().nullable().optional(),
  dmStudentId: z.number().int().nullable().optional(),
  dmPeerId:    z.number().int().nullable().optional(),
  content:     z.string().min(1, 'Le message ne peut pas être vide').max(10000, 'Message trop long (max 10 000 caractères)'),
  channelName: z.string().nullable().optional(),
  promoId:     z.number().int().nullable().optional(),
  replyToId:      z.number().int().nullable().optional(),
  replyToAuthor:  z.string().nullable().optional(),
  replyToPreview: z.string().nullable().optional(),
}).refine(data => data.channelId || data.dmStudentId, {
  message: 'Un canal ou un destinataire DM est requis.',
})

const editMessageSchema = z.object({
  content: z.string().min(1, 'Le message ne peut pas être vide').max(10000, 'Message trop long (max 10 000 caractères)'),
})

const reportSchema = z.object({
  reason:  z.string().min(1).max(100).optional().default('other'),
  details: z.string().max(1000).nullable().optional(),
})

const pinSchema = z.object({
  messageId: z.number().int().positive('messageId invalide'),
  pinned:    z.union([z.boolean(), z.number().int().min(0).max(1)]),
})

// reactionsJson : string JSON max 4 KB, doit etre un objet clef->count.
const reactionsSchema = z.object({
  msgId:         z.number().int().positive('msgId invalide'),
  reactionsJson: z.string().max(4000, 'reactionsJson trop long').refine(
    (s) => {
      try {
        const parsed = JSON.parse(s)
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      } catch { return false }
    },
    { message: 'reactionsJson doit etre un objet JSON valide' },
  ),
})

// Vote sondage : liste d'indices choisis (toujours un array, meme en single-choice).
const voteSchema = z.object({
  options: z.array(z.number().int().nonnegative().max(50)).max(10),
})

const searchAllSchema = z.object({
  query:   z.string().min(1).max(200),
  limit:   z.number().int().min(1).max(50).optional(),
  promoId: z.number().int().positive().nullable().optional(),
  userId:  z.number().int().nullable().optional(),
})

// ── Helper audit log ─────────────────────────────────────────────────────────
function audit(req, action, target, details) {
  try {
    const { logAudit } = require('../db/models/admin')
    logAudit({
      actorId: req.user?.id, actorName: req.user?.name, actorType: req.user?.type,
      action, target, details: details ? JSON.stringify(details) : null, ip: req.ip,
    })
  } catch { /* non bloquant */ }
}

// ── Lecture ───────────────────────────────────────────────────────────────────
/**
 * Interlocuteur des lectures DM. Un etudiant qui lit la boite d'un camarade
 * (DM entre etudiants, boite du plus petit id) n'y voit que les messages
 * dont il est l'interlocuteur, quel que soit le `peer` demande.
 */
function dmScope(req) {
  if (req.user.type === 'student' && Number(req.params.studentId) !== req.user.id) {
    return { peer: req.user.id, strict: true }
  }
  return { peer: req.query.peer ? Number(req.query.peer) : null, strict: false }
}

router.get('/channel/:channelId',       requireChannelAccess, wrap((req) => queries.getChannelMessages(Number(req.params.channelId))))
router.get('/dm/:studentId',            requireDmParticipant, wrap((req) => {
  const { peer, strict } = dmScope(req)
  return queries.getDmMessages(Number(req.params.studentId), peer, strict)
}))
router.get('/channel/:channelId/page',  requireChannelAccess, wrap((req) => {
  const before = req.query.before ? Number(req.query.before) : null
  return queries.getChannelMessagesPage(Number(req.params.channelId), before)
}))
router.get('/dm/:studentId/page', requireDmParticipant, wrap((req) => {
  const before = req.query.before ? Number(req.query.before) : null
  const { peer, strict } = dmScope(req)
  return queries.getDmMessagesPage(Number(req.params.studentId), before, peer, strict)
}))
router.get('/search', requireChannelAccess, wrap((req) => queries.searchMessages(Number(req.query.channelId), req.query.q)))
router.post('/search-all', validate(searchAllSchema), wrap((req) => {
  const { query, limit } = req.body
  // Etudiants : force a leur propre promo + propre userId (pas de cross-user/promo).
  // Teachers/admins : peuvent restreindre a une promo/user specifiques mais seulement
  // dans leurs promos (teacher_promos). Sinon, le teacher passe null pour tout ouvrir
  // mais les DMs d autres users restent filtres par searchAllMessages.
  const promoId = req.user.type === 'student' ? req.user.promo_id : (req.body.promoId ?? null)
  const userId  = req.user.type === 'student' ? req.user.id : (req.body.userId ?? null)
  const privateViewerId = req.user.type === 'student' ? req.user.id : null
  return queries.searchAllMessages(promoId, query, limit ?? 8, userId, privateViewerId)
}))
router.get('/pinned/:channelId', requireChannelAccess, wrap((req) => queries.getPinnedMessages(Number(req.params.channelId))))
// Un etudiant ne liste que ses propres contacts.
router.get('/dm-contacts/:studentId', (req, res, next) => {
  if (req.user?.type === 'student' && Number(req.params.studentId) !== req.user.id) {
    return res.status(403).json({ ok: false, error: 'Vous ne pouvez consulter que vos propres conversations.' })
  }
  next()
}, requireDmParticipant, wrap((req) => queries.getRecentDmContacts(Number(req.params.studentId), Number(req.query.limit) || 15)))
router.get('/dm/:studentId/search', requireDmParticipant, wrap((req) => {
  const { peer, strict } = dmScope(req)
  return queries.searchDmMessages(Number(req.params.studentId), req.query.q, peer, strict)
}))

router.get('/dm-files', requireRole('teacher'), wrap(() => queries.getDmFiles()))

// ── Ecriture ──────────────────────────────────────────────────────────────────
const MessageService = require('../services/messages')

router.post('/', messageLimiter, validate(sendMessageSchema), (req, res) => {
  try {
    const { message, pushPayload } = MessageService.create(req.body, req.user)

    // Audit log
    audit(req, 'message:create', `message:${message.id}`, {
      channelId: req.body.channelId, dmStudentId: req.body.dmStudentId,
    })

    // Envoi cible via Socket.io (transport, pas logique metier)
    const io = req.app.get('io')
    if (io) {
      if (req.body.dmStudentId) {
        io.to(`user:${req.body.dmStudentId}`).emit('msg:new', pushPayload)
        const peerId = req.body.dmPeerId ?? req.user.id
        if (peerId !== req.body.dmStudentId) {
          io.to(`user:${peerId}`).emit('msg:new', pushPayload)
        }
      } else if (req.body.channelId) {
        // Salles deduites du canal en base, jamais du promoId envoye par le
        // client ; un canal prive ne va qu'a ses membres et a l'equipe.
        const ch = getChannel(req.body.channelId)
        if (ch) io.to(channelRooms(ch)).emit('msg:new', pushPayload)
      }
    }

    res.json({ ok: true, data: message })
  } catch (err) {
    const status = err.statusCode || 400
    res.status(status).json({ ok: false, error: err.message })
  }
})

router.post('/pin', requireRole('teacher'), validate(pinSchema), wrap((req) => {
  // Verifie que le prof est responsable de la promo du message avant de pin/unpin.
  const { getDb } = require('../db/connection')
  const row = getDb().prepare(`
    SELECT c.promo_id FROM messages m
    LEFT JOIN channels c ON c.id = m.channel_id
    WHERE m.id = ? AND m.deleted_at IS NULL
  `).get(req.body.messageId)
  if (!row) throw new NotFoundError('Message introuvable.')
  if (req.user.type !== 'admin' && row.promo_id) {
    const teacherId = Math.abs(req.user.id)
    const owns = getDb().prepare(
      'SELECT 1 FROM teacher_promos WHERE teacher_id = ? AND promo_id = ? LIMIT 1'
    ).get(teacherId, row.promo_id)
    if (!owns) throw new ForbiddenError('Ce message n\'appartient pas à vos promotions.')
  }
  return queries.togglePinMessage(req.body.messageId, req.body.pinned)
}))

// ── Vote sondage ─────────────────────────────────────────────────────────────
// POST /api/messages/:id/vote  body: { options: [0, 2] }
// Access control : meme regle que les reactions (membre de la promo ou participant du DM).
router.post('/:id/vote', validate(voteSchema), (req, res) => {
  try {
    const messageId = Number(req.params.id)
    if (!Number.isInteger(messageId) || messageId <= 0) {
      return res.status(400).json({ ok: false, error: 'ID de message invalide.' })
    }

    const msg = getMessageForAccess(messageId)
    if (!msg) return res.status(404).json({ ok: false, error: 'Message introuvable.' })
    if (!canAccessMessage(req.user, msg)) {
      return res.status(403).json({ ok: false, error: 'Acces non autorise.' })
    }

    const userKey = req.user?.id
    if (!userKey) return res.status(401).json({ ok: false, error: 'Session requise.' })

    const { state } = queries.voteOnPoll(messageId, userKey, req.body.options)

    audit(req, 'message:poll-vote', `message:${messageId}`, { options: req.body.options })

    // Broadcast temps reel aux autres clients concernes
    const io = req.app.get('io')
    if (io) {
      const payload = { messageId, poll_votes: state }
      if (msg.dm_student_id) {
        const rooms = [`user:${msg.dm_student_id}`]
        if (msg.dm_peer_id != null) rooms.push(`user:${msg.dm_peer_id}`)
        io.to(rooms).emit('msg:poll-update', payload)
      } else {
        const ch = getChannel(msg.channel_id)
        if (ch) io.to(channelRooms(ch)).emit('msg:poll-update', payload)
      }
    }

    res.json({ ok: true, data: state })
  } catch (err) {
    const status = err.statusCode || 400
    res.status(status).json({ ok: false, error: err.message })
  }
})

// Le client envoie l'etat complet qu'il affiche ; le modele n'en retient que
// la reaction de l'utilisateur courant (les autres restent celles de la base).
router.post('/reactions', validate(reactionsSchema), (req, res, next) => {
  const msg = getMessageForAccess(req.body.msgId)
  if (!msg) return res.status(404).json({ ok: false, error: 'Message introuvable.' })
  if (!canAccessMessage(req.user, msg)) return res.status(403).json({ ok: false, error: 'Accès non autorisé.' })
  next()
}, wrap((req) => queries.updateReactions(req.body.msgId, req.body.reactionsJson, req.user.name ?? '')))

router.delete('/:id', requireMessageOwner, (req, res) => {
  try {
    const changes = queries.deleteMessage(Number(req.params.id))
    audit(req, 'message:delete', `message:${req.params.id}`)
    res.json({ ok: true, data: changes })
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message })
  }
})

router.patch('/:id', requireMessageOwner, validate(editMessageSchema), (req, res) => {
  try {
    const changes = queries.editMessage(Number(req.params.id), req.body.content)
    audit(req, 'message:edit', `message:${req.params.id}`, { newContentLength: req.body.content.length })
    res.json({ ok: true, data: changes })
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message })
  }
})

// ── Signalement de message ──────────────────────────────────────────────────
router.post('/:id/report', validate(reportSchema), (req, res, next) => {
  // On ne signale que ce qu'on peut lire.
  const msg = getMessageForAccess(Number(req.params.id))
  if (!msg) return res.status(404).json({ ok: false, error: 'Message introuvable.' })
  if (!canAccessMessage(req.user, msg)) return res.status(403).json({ ok: false, error: 'Accès non autorisé.' })
  next()
}, wrap((req) => {
  const messageId = Number(req.params.id)
  const { reason, details } = req.body
  audit(req, 'message:report', `message:${messageId}`, { reason })
  return queries.createReport({
    messageId,
    reporterId: Math.abs(req.user.id),
    reporterName: req.user.name,
    reporterType: req.user.type,
    reason: reason || 'other',
    details: details || null,
  })
}))

module.exports = router
