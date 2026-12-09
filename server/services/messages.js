/**
 * MessageService : logique metier de creation de message.
 * Extrait de server/routes/messages.js pour separation des responsabilites.
 */
const queries = require('../db/index')
const { ForbiddenError, NotFoundError, AppError } = require('../utils/errors')
const { safeAuthorType } = require('../utils/roles')
const { getChannel, canAccessChannel } = require('../utils/access')

/**
 * Valide les permissions DM et l'existence du destinataire, et fixe
 * l'interlocuteur stocke (dm_peer_id) : l'autre participant que le
 * proprietaire de la boite.
 */
function validateDm(payload, user) {
  if (!payload.dmStudentId) return

  const { getDb } = require('../db/connection')

  if (user.type === 'student') {
    const peerId = payload.dmPeerId
    if (peerId != null && peerId > 0) {
      // DM etudiant-etudiant : verifier meme promo
      const sender = getDb().prepare('SELECT promo_id FROM students WHERE id = ?').get(user.id)
      const recipient = getDb().prepare('SELECT promo_id FROM students WHERE id = ?').get(peerId)
      if (!sender || !recipient || sender.promo_id !== recipient.promo_id) {
        throw new ForbiddenError('Vous ne pouvez contacter que les etudiants de votre promo.')
      }
      // Normaliser la boite : dm_student_id = min, dmPeerId = max
      payload.dmStudentId = Math.min(user.id, peerId)
      payload.dmPeerId = Math.max(user.id, peerId)
    } else {
      // DM etudiant-prof : dans sa propre boite, vers un enseignant existant
      if (payload.dmStudentId !== user.id) {
        throw new ForbiddenError('Vous ne pouvez envoyer des messages que dans vos propres conversations.')
      }
      if (peerId != null && peerId < 0) {
        const teacher = getDb().prepare('SELECT id FROM teachers WHERE id = ?').get(-peerId)
        if (!teacher) throw new NotFoundError('Destinataire introuvable.')
      } else {
        payload.dmPeerId = null
      }
    }
  } else {
    // Enseignant, intervenant, admin : l'interlocuteur est l'expediteur
    // lui-meme, quoi que le client envoie.
    payload.dmPeerId = user.id
  }

  // Verifier que le destinataire (boite) existe
  const exists = getDb().prepare('SELECT id FROM students WHERE id = ?').get(payload.dmStudentId)
  if (!exists) {
    throw new NotFoundError('Destinataire introuvable.')
  }
}

/**
 * Verifie que l'auteur peut ecrire dans le canal : canal existant, de sa
 * promo et, s'il est prive, dont il est membre ; non archive ; pas un canal
 * d'annonce pour un etudiant.
 */
function validateChannel(payload, user) {
  if (!payload.channelId) return

  const ch = getChannel(payload.channelId)
  if (!ch) throw new NotFoundError('Canal introuvable.')
  if (!canAccessChannel(user, ch)) {
    throw new ForbiddenError('Accès non autorisé à ce canal.')
  }

  if (ch.archived) {
    throw new ForbiddenError('Ce canal est archive. Vous ne pouvez plus y poster.')
  }

  if (user.type === 'student' && ch.type === 'annonce') {
    throw new ForbiddenError('Les etudiants ne peuvent pas poster dans les canaux d\'annonce.')
  }
}

/**
 * Parse les mentions dans le contenu du message.
 */
function parseMentions(content) {
  const rawContent = content ?? ''
  const mentionEveryone = /@everyone\b/i.test(rawContent)
  const mentionNames = []
  const re = /@([\w][\w.\-]*)/g
  let m
  while ((m = re.exec(rawContent)) !== null) {
    const name = m[1].toLowerCase()
    if (name !== 'everyone') mentionNames.push(m[1])
  }
  return { mentionEveryone, mentionNames }
}

const { POLL_MARKER } = require('../constants/poll');

/**
 * Substitue le marqueur poll par "Sondage : <question>" dans les previews de
 * notification — sinon le JSON brut leak dans les toasts et les push mobiles.
 */
function buildPreview(raw) {
  const src = raw ?? '';
  if (src.startsWith(POLL_MARKER)) {
    const firstLine = src.split('\n', 1)[0];
    try {
      const def = JSON.parse(firstLine.slice(POLL_MARKER.length));
      const q = typeof def?.q === 'string' ? def.q : '';
      return ('Sondage : ' + q).slice(0, 80);
    } catch { /* fallback au nettoyage standard */ }
  }
  return src.replace(/[*_`>#[\]!]/g, '').slice(0, 80);
}

/**
 * Construit le payload de push notification Socket.io.
 */
function buildPushPayload(payload, user, message, mentions) {
  return {
    channelId: payload.channelId ?? null,
    dmStudentId: payload.dmStudentId ?? null,
    authorName: user.name ?? null,
    channelName: payload.channelName ?? null,
    promoId: payload.promoId ?? null,
    preview: buildPreview(payload.content),
    mentionEveryone: mentions.mentionEveryone,
    mentionNames: mentions.mentionNames,
    message: payload.dmStudentId ? message : undefined,
  }
}

/**
 * Cree un message et retourne { message, pushPayload }.
 */
function create(payload, user) {
  // Forcer l'identite depuis le JWT (anti-usurpation)
  payload.authorName = user.name
  payload.authorId = user.id
  payload.authorType = safeAuthorType(user.type)

  // Validations
  validateDm(payload, user)
  validateChannel(payload, user)

  // Insertion
  const result = queries.sendMessage(payload)
  const message = queries.getMessageById(Number(result.lastInsertRowid))
  if (!message) {
    throw new AppError('Le message a ete insere mais n\'a pas pu etre relu.', 500)
  }

  // Mentions
  const mentions = parseMentions(payload.content)

  // Push payload
  const pushPayload = buildPushPayload(payload, user, message, mentions)

  return { message, pushPayload }
}

module.exports = { create, validateDm, validateChannel, parseMentions, buildPushPayload }
