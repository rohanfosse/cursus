// ─── Modele uploads : tracking owner + scope des fichiers servis sous /uploads
//
// Pourquoi : avant, le middleware /uploads (server/index.js) ne validait que
// la signature du JWT. N'importe quel utilisateur authentifie pouvait donc
// telecharger n'importe quel fichier dont il connaissait/devinait le nom.
// Avec ~48 bits d'entropie (Date.now + 6 hex bytes), le brute-force est
// infaisable mais l'interception (URL vue dans devtools, log, ecran d'un
// camarade) restait exploitable.
//
// Ce modele track chaque upload : owner (qui a uploade), kind (a quoi ca sert),
// channel_id / dm_peer_id / travail_id (scope d'acces). Le middleware
// `canAccessUpload` decide en fonction.

const { getDb } = require('../connection')
const { getChannel, canAccessChannel } = require('../../utils/access')

const VALID_KINDS = new Set([
  'message-attachment', // pj dans un message canal
  'dm-attachment',      // pj dans un DM
  'depot',              // rendu de devoir
  'document',           // doc dans Documents
  'photo-profile',      // photo de profil
  'signature',          // signature scannee
  'image-paste',        // collage d'image dans un message
  'audio',              // memo vocal
  'attachment',         // generique fallback
])

/**
 * Enregistre un upload. Idempotent sur `filename` (PRIMARY KEY).
 *
 * @param {object} opts
 * @param {string} opts.filename     Nom de fichier (resultat multer)
 * @param {number} opts.ownerId      ID de l'uploader (cote teacher : positif, on stocke abs)
 * @param {string} opts.ownerType    'student' | 'teacher' | 'ta' | 'admin'
 * @param {string} [opts.kind]       Kind dans VALID_KINDS (defaut 'attachment')
 * @param {number} [opts.channelId]
 * @param {number} [opts.dmPeerId]
 * @param {number} [opts.travailId]
 * @param {number} [opts.promoId]
 * @param {number} [opts.fileSize]
 * @param {string} [opts.originalName]
 */
function recordUpload({ filename, ownerId, ownerType, kind, channelId, dmPeerId, travailId, promoId, fileSize, originalName }) {
  const k = VALID_KINDS.has(kind) ? kind : 'attachment'
  return getDb().prepare(`
    INSERT OR REPLACE INTO uploads
      (filename, owner_id, owner_type, kind, channel_id, dm_peer_id, travail_id, promo_id, file_size, original_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    filename,
    Math.abs(Number(ownerId)),
    ownerType,
    k,
    channelId ?? null,
    dmPeerId ?? null,
    travailId ?? null,
    promoId ?? null,
    fileSize ?? null,
    originalName ?? null,
  )
}

/** Fixe la portee d'un fichier deja enregistre (POST /api/files/scope). */
function setUploadScope(filename, { kind, channelId, dmPeerId, travailId, promoId }) {
  const k = VALID_KINDS.has(kind) ? kind : 'attachment'
  return getDb().prepare(`
    UPDATE uploads SET kind = ?, channel_id = ?, dm_peer_id = ?, travail_id = ?, promo_id = ?
     WHERE filename = ?
  `).run(k, channelId ?? null, dmPeerId ?? null, travailId ?? null, promoId ?? null, filename)
}

/** Lookup d'une entree par filename. Retourne null si absente (legacy file). */
function getUpload(filename) {
  return getDb().prepare('SELECT * FROM uploads WHERE filename = ?').get(filename) ?? null
}

/**
 * Verifie qu'un user peut acceder a un fichier.
 *
 * Regles :
 *  - admin : toujours OK
 *  - photo-profile : OK pour tout user authentifie (publique au sein de l'app)
 *  - owner du fichier : OK
 *  - teacher / ta : OK s'il fait partie de l'equipe de la promo associee
 *    (canal, devoir, document, etudiant du DM), ou s'il est l'interlocuteur.
 *  - student : canal qu'il peut lire, document ou ressource de sa promo,
 *    DM dont il est l'interlocuteur ; un rendu reste a son auteur et, sur un
 *    travail de groupe, aux membres du groupe.
 *  - Pas de portee : l'auteur seul (voir _canAccessByScope).
 *  - Pas d'entree dans `uploads` (legacy) : OK pour tout user authentifie
 *    (compatibilite ascendante — les anciens fichiers n'avaient pas de row).
 *
 * @param {object} user  req.user (JWT decode)
 * @param {string} filename
 * @returns {boolean}
 */
function canAccessUpload(user, filename) {
  if (!user) return false
  if (user.type === 'admin') return true

  const row = getUpload(filename)
  // Legacy : aucune entree -> on autorise les utilisateurs authentifies pour
  // ne pas casser les URLs deja stockees dans messages.content / depots.
  // Une fois la transition complete (toutes les nouvelles uploads ont une row),
  // on pourra durcir en bloquant les legacy.
  if (!row) return true

  const meId = Math.abs(Number(user.id))

  // Photos de profil : visibles dans toute l'app.
  if (row.kind === 'photo-profile') return true

  // Owner direct.
  if (row.owner_id === meId && row.owner_type === user.type) return true

  // Pour le reste : on delegue les checks scope a un helper qui interroge la
  // DB selon le contexte (canal/DM/travail).
  return _canAccessByScope(user, row)
}

/**
 * Equipe de la promo, avec les memes liens que requirePromoMember : un
 * enseignant par teacher_promos, un intervenant par un projet de la promo
 * (teacher_projects).
 */
function staffManagesPromo(user, promoId) {
  const staffId = Math.abs(Number(user.id))
  if (user.type === 'teacher') {
    return !!getDb().prepare(
      'SELECT 1 FROM teacher_promos WHERE teacher_id = ? AND promo_id = ? LIMIT 1'
    ).get(staffId, promoId)
  }
  if (user.type === 'ta') {
    return !!getDb().prepare(`
      SELECT 1 FROM teacher_projects tp
      JOIN projects p ON p.id = tp.project_id
      WHERE tp.teacher_id = ? AND p.promo_id = ?
      LIMIT 1
    `).get(staffId, promoId)
  }
  return false
}

function _canAccessByScope(user, row) {
  const db = getDb()
  const meId = Math.abs(Number(user.id))
  const student = user.type === 'student'

  // Devoir. Un rendu (kind 'depot') : son auteur (owner, deja passe), les
  // membres du groupe pour un travail de groupe, l'equipe de la promo. Une
  // ressource ou un document du devoir : toute la promo.
  if (row.travail_id) {
    const t = db.prepare('SELECT promo_id, group_id FROM travaux WHERE id = ?').get(row.travail_id)
    if (!t) return false
    if (!student) return staffManagesPromo(user, t.promo_id)
    if (user.promo_id !== t.promo_id) return false
    if (row.kind !== 'depot') return true
    if (!t.group_id) return false
    return !!db.prepare(
      'SELECT 1 FROM group_members WHERE group_id = ? AND student_id = ? LIMIT 1'
    ).get(t.group_id, meId)
  }

  // Canal : la regle de lecture du canal (promo, membres d'un canal prive).
  if (row.channel_id) {
    const ch = getChannel(row.channel_id)
    if (!ch) return false
    return student ? canAccessChannel(user, ch) : staffManagesPromo(user, ch.promo_id)
  }

  // Document de promo.
  if (row.promo_id) {
    return student ? user.promo_id === row.promo_id : staffManagesPromo(user, row.promo_id)
  }

  // DM : l'interlocuteur, compare en id signe (l'etudiant 3 n'est pas
  // l'enseignant -3) ; et l'equipe de la promo de l'etudiant concerne, qui
  // lit deja ces conversations (demandes de signature comprises).
  if (row.dm_peer_id) {
    if (Number(user.id) === Number(row.dm_peer_id)) return true
    if (student) return false
    const studentId = row.owner_type === 'student' ? row.owner_id : (row.dm_peer_id > 0 ? row.dm_peer_id : null)
    const s = studentId ? db.prepare('SELECT promo_id FROM students WHERE id = ?').get(studentId) : null
    return !!s && staffManagesPromo(user, s.promo_id)
  }

  // Pas de portee : seul l'auteur (et l'admin).
  return false
}

/** Supprime l'entree (utilise pour purge de fichiers orphelins). */
function deleteUpload(filename) {
  return getDb().prepare('DELETE FROM uploads WHERE filename = ?').run(filename)
}

module.exports = {
  recordUpload,
  getUpload,
  setUploadScope,
  canAccessUpload,
  deleteUpload,
  VALID_KINDS,
}
