// ─── Regles d'acces partagees : canaux et messages directs ──────────────────
//
// Un seul endroit decide qui voit quoi ; les routes, le service d'envoi, les
// signets et le socket s'y referent.
//
// Canal : un etudiant voit les canaux de sa promo et, parmi eux, les canaux
// prives dont il est membre (channels.members, liste JSON d'ids etudiants).
// Les enseignants et intervenants passent.
//
// Message direct : la boite porte l'id d'un etudiant (dm_student_id) et
// dm_peer_id designe l'autre participant, enseignant (id negatif) ou
// etudiant (DM entre etudiants : la boite est celle du plus petit id,
// dm_peer_id le plus grand). Les messages anterieurs a la v98 ecrits par le
// proprietaire de la boite n'ont pas d'interlocuteur connu (dm_peer_id
// NULL) : seuls ce proprietaire et l'equipe pedagogique les voient.
const connection = require('../db/connection')
const { hasRole } = require('../permissions')

function db() { return connection.getDb() }

/** Ids des membres d'un canal prive ; [] si la liste est vide ou illisible. */
function channelMembers(raw) {
  if (Array.isArray(raw)) return raw.map(Number)
  if (!raw) return []
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list.map(Number) : []
  } catch { return [] }
}

function getChannel(channelId) {
  if (!channelId) return null
  return db().prepare(
    'SELECT id, promo_id, type, archived, is_private, members FROM channels WHERE id = ?'
  ).get(channelId) ?? null
}

/** Promo d'un etudiant : celle du jeton, sinon la base (envois programmes). */
function studentPromo(user) {
  if (user.promo_id != null) return user.promo_id
  return db().prepare('SELECT promo_id FROM students WHERE id = ?').get(user.id)?.promo_id ?? null
}

/** L'utilisateur peut-il lire ce canal et y ecrire ? */
function canAccessChannel(user, ch) {
  if (!user || !ch) return false
  if (user.type !== 'student') return true
  if (studentPromo(user) !== ch.promo_id) return false
  return !ch.is_private || channelMembers(ch.members).includes(Number(user.id))
}

/**
 * Salles socket qui recoivent l'activite d'un canal : la promo pour un canal
 * public ; pour un canal prive, ses membres et l'equipe pedagogique.
 */
function channelRooms(ch) {
  if (!ch.is_private) return [`promo:${ch.promo_id}`]
  return [...channelMembers(ch.members).map((id) => `user:${id}`), 'staff']
}

/** Intervenant affecte (via un projet) a la promo de l'etudiant. */
function taCoversStudent(user, studentId) {
  return !!db().prepare(`
    SELECT 1 FROM students s
    JOIN projects p ON p.promo_id = s.promo_id
    JOIN teacher_projects tp ON tp.project_id = p.id
    WHERE s.id = ? AND tp.teacher_id = ?
    LIMIT 1
  `).get(studentId, Math.abs(Number(user.id)))
}

/** msg : { dm_student_id, dm_peer_id, author_id } */
function canAccessDmMessage(user, msg) {
  if (!user) return false
  if (hasRole(user.type, 'teacher')) return true
  const me = Number(user.id)
  if (msg.dm_student_id === me || msg.dm_peer_id === me || msg.author_id === me) return true
  if (user.type === 'ta') return taCoversStudent(user, msg.dm_student_id)
  return false
}

/** Message non supprime, avec les colonnes utiles au controle d'acces. */
function getMessageForAccess(messageId) {
  return db().prepare(
    'SELECT id, channel_id, dm_student_id, dm_peer_id, author_id FROM messages WHERE id = ? AND deleted_at IS NULL'
  ).get(messageId) ?? null
}

/** Acces a un message de canal ou de DM. */
function canAccessMessage(user, msg) {
  if (!msg) return false
  if (msg.dm_student_id) return canAccessDmMessage(user, msg)
  if (msg.channel_id) return canAccessChannel(user, getChannel(msg.channel_id))
  return false
}

module.exports = {
  channelMembers,
  getChannel,
  canAccessChannel,
  channelRooms,
  taCoversStudent,
  canAccessDmMessage,
  getMessageForAccess,
  canAccessMessage,
}
