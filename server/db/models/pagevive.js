// ─── Liaison avec Page vive : cles des enseignants, promos reliees ──────────
//
// La cle de liaison est creee dans Page vive et collee dans Cursus par
// l'enseignant. Elle ouvre l'API de lecture de Page vive pour ses promos et
// ses espaces : elle est gardee chiffree (utils/crypto) et ne repart jamais
// vers le client. Une liaison relie une promo Cursus a une promo et un espace
// Page vive par la cle d'un enseignant ; retirer la cle retire ses liaisons
// (cascade, voir la migration v100).
const { getDb } = require('../connection')
const { encrypt, decrypt } = require('../../utils/crypto')

/** Debut de la cle, montre dans les reglages pour la reconnaitre. */
function debutDe(cle) {
  return cle.slice(0, 8)
}

/** Cle en clair d'un enseignant, ou null. */
function getCle(teacherId) {
  const row = getDb().prepare('SELECT cle_chiffree FROM pagevive_cles WHERE teacher_id = ?').get(teacherId)
  return row ? decrypt(row.cle_chiffree) : null
}

/** Ce que les reglages affichent : jamais la cle elle-meme. */
function getCleInfo(teacherId) {
  const row = getDb().prepare('SELECT debut, created_at FROM pagevive_cles WHERE teacher_id = ?').get(teacherId)
  return row ? { debut: row.debut, creeeLe: row.created_at } : null
}

/**
 * Enregistre ou remplace la cle. ON CONFLICT DO UPDATE, pas INSERT OR
 * REPLACE : un REPLACE supprime la ligne, donc toutes les liaisons en cascade.
 */
function setCle(teacherId, cle) {
  getDb().prepare(`
    INSERT INTO pagevive_cles (teacher_id, cle_chiffree, debut, created_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(teacher_id) DO UPDATE SET
      cle_chiffree = excluded.cle_chiffree,
      debut        = excluded.debut,
      created_at   = excluded.created_at
  `).run(teacherId, encrypt(cle), debutDe(cle))
}

/** Retire la cle et, par cascade, les liaisons qu'elle portait. Rend leur nombre. */
function deleteCle(teacherId) {
  const db = getDb()
  return db.transaction(() => {
    const n = db.prepare('SELECT COUNT(*) AS n FROM pagevive_liaisons WHERE teacher_id = ?').get(teacherId).n
    db.prepare('DELETE FROM pagevive_cles WHERE teacher_id = ?').run(teacherId)
    return n
  })()
}

function liaisonDe(row) {
  if (!row) return null
  return {
    promoId:          row.promo_id,
    pagevivePromoId:  row.pagevive_promo_id,
    pagevivePromoNom: row.pagevive_promo_nom,
    espace:           row.espace,
    espaceTitre:      row.espace_titre,
    enseignantId:     row.teacher_id,
    enseignantNom:    row.teacher_name ?? null,
    creeeLe:          row.created_at,
  }
}

function getLiaison(promoId) {
  return liaisonDe(getDb().prepare(`
    SELECT l.*, t.name AS teacher_name
      FROM pagevive_liaisons l
      LEFT JOIN teachers t ON t.id = l.teacher_id
     WHERE l.promo_id = ?
  `).get(promoId))
}

function getLiaisonsDeLaCle(teacherId) {
  return getDb().prepare('SELECT * FROM pagevive_liaisons WHERE teacher_id = ?').all(teacherId).map(liaisonDe)
}

/** Toutes les liaisons, pour l'interrogation des parties en cours (C5). */
function getToutesLesLiaisons() {
  return getDb().prepare('SELECT * FROM pagevive_liaisons').all().map(liaisonDe)
}

function setLiaison(promoId, { teacherId, pagevivePromoId, pagevivePromoNom, espace, espaceTitre }) {
  getDb().prepare(`
    INSERT INTO pagevive_liaisons
      (promo_id, teacher_id, pagevive_promo_id, pagevive_promo_nom, espace, espace_titre, created_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(promo_id) DO UPDATE SET
      teacher_id         = excluded.teacher_id,
      pagevive_promo_id  = excluded.pagevive_promo_id,
      pagevive_promo_nom = excluded.pagevive_promo_nom,
      espace             = excluded.espace,
      espace_titre       = excluded.espace_titre,
      created_at         = excluded.created_at
  `).run(promoId, teacherId, pagevivePromoId, pagevivePromoNom, espace, espaceTitre)
  return getLiaison(promoId)
}

function deleteLiaison(promoId) {
  return getDb().prepare('DELETE FROM pagevive_liaisons WHERE promo_id = ?').run(promoId).changes
}

module.exports = {
  getCle,
  getCleInfo,
  setCle,
  deleteCle,
  getLiaison,
  getLiaisonsDeLaCle,
  getToutesLesLiaisons,
  setLiaison,
  deleteLiaison,
}
