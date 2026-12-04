// ─── Liaison avec Page vive (etape C3 du pont) ──────────────────────────────
//
//   GET    /api/pagevive/cle                cle de l'enseignant (debut, date ; jamais la cle)
//   PUT    /api/pagevive/cle                { cle } : verifiee aupres de Page vive puis gardee chiffree
//   DELETE /api/pagevive/cle                retire la cle et ses liaisons
//   GET    /api/pagevive/promos             promos et espaces Page vive de l'enseignant
//   GET    /api/pagevive/liaisons/:promoId  liaison d'une promo Cursus
//   PUT    /api/pagevive/liaisons/:promoId  { pagevivePromoId, espace }
//   DELETE /api/pagevive/liaisons/:promoId
//
// Reserve aux enseignants ; une liaison se gere par un enseignant responsable
// de la promo (teacher_promos), comme le reste de la promo.
const router = require('express').Router()
const { requireRole, requirePromoAdmin, promoFromParam } = require('../middleware/authorize')
const wrap = require('../utils/wrap')
const { AppError, NotFoundError } = require('../utils/errors')
const { getDb } = require('../db/connection')
const model = require('../db/models/pagevive')
const { PageviveError, listerPromos } = require('../services/pagevive')

// Format annonce par Page vive : pv_ et 32 octets en base64url. Borne large
// pour ne pas refuser une cle si la longueur change.
const FORMAT_CLE = /^pv_[A-Za-z0-9_-]{20,200}$/

const enseignantId = (req) => Math.abs(Number(req.user.id))

/** Erreur de Page vive -> statut et message pour l'enseignant. */
function traduire(err, cleNeuve) {
  switch (err.code) {
    case 'cle-invalide':
      return cleNeuve
        ? { status: 400, error: 'Page vive refuse cette clé. Vérifie-la, ou crées-en une autre dans Page vive.' }
        : { status: 409, error: "Ta clé Page vive n'est plus acceptée : remplace-la dans Réglages, Intégrations." }
    case 'introuvable':
      return { status: 404, error: 'Introuvable dans Page vive.' }
    default:
      // wrap() remplace tout message 5xx par « Erreur interne » : la panne de
      // Page vive doit rester lisible, d'ou ce traitement a part.
      return { status: 502, error: 'Page vive ne répond pas, réessaie dans un moment.' }
  }
}

/** Comme wrap(), plus les erreurs de Page vive. */
function route(fn, { cleNeuve = false } = {}) {
  return async (req, res) => {
    try {
      res.json({ ok: true, data: await fn(req) })
    } catch (err) {
      if (err instanceof PageviveError) {
        const { status, error } = traduire(err, cleNeuve)
        return res.status(status).json({ ok: false, error })
      }
      return wrap(() => { throw err })(req, res)
    }
  }
}

function cleRequise(req) {
  const cle = model.getCle(enseignantId(req))
  if (!cle) throw new AppError("Ajoute d'abord ta clé Page vive dans Réglages, Intégrations.", 409)
  return cle
}

/** La promo et l'espace existent-ils parmi ceux que la cle ouvre ? */
function trouver(promos, pagevivePromoId, espace) {
  const promo = promos.find((p) => p.id === pagevivePromoId)
  const esp = promo?.espaces.find((e) => e.nom === espace)
  return promo && esp ? { promo, espace: esp } : null
}

router.use(requireRole('teacher'))

// ── Cle de l'enseignant ─────────────────────────────────────────────────────
router.get('/cle', route((req) => ({ cle: model.getCleInfo(enseignantId(req)) })))

router.put('/cle', route(async (req) => {
  const cle = typeof req.body?.cle === 'string' ? req.body.cle.trim() : ''
  if (!FORMAT_CLE.test(cle)) {
    throw new AppError('Clé invalide : copie-la depuis Page vive, elle commence par pv_.', 400)
  }
  const me = enseignantId(req)
  const promos = await listerPromos(cle)
  model.setCle(me, cle)
  // Une cle d'un autre compte Page vive n'ouvre plus les espaces deja relies :
  // ces liaisons sont retirees plutot que laissees en panne.
  let liaisonsRetirees = 0
  for (const l of model.getLiaisonsDeLaCle(me)) {
    if (!trouver(promos, l.pagevivePromoId, l.espace)) {
      liaisonsRetirees += model.deleteLiaison(l.promoId)
    }
  }
  return { cle: model.getCleInfo(me), liaisonsRetirees }
}, { cleNeuve: true }))

router.delete('/cle', route((req) => ({ liaisonsRetirees: model.deleteCle(enseignantId(req)) })))

// ── Promos et espaces Page vive (pour le choix de la liaison) ───────────────
router.get('/promos', route(async (req) => ({ promos: await listerPromos(cleRequise(req)) })))

// ── Liaison d'une promo Cursus ──────────────────────────────────────────────
const promoAdmin = requirePromoAdmin(promoFromParam)

function promoCursusExiste(promoId) {
  if (!getDb().prepare('SELECT 1 FROM promotions WHERE id = ?').get(promoId)) {
    throw new NotFoundError('Promotion introuvable.')
  }
}

router.get('/liaisons/:promoId', promoAdmin, route((req) => {
  const promoId = Number(req.params.promoId)
  promoCursusExiste(promoId)
  return { liaison: model.getLiaison(promoId) }
}))

router.put('/liaisons/:promoId', promoAdmin, route(async (req) => {
  const promoId = Number(req.params.promoId)
  promoCursusExiste(promoId)
  const pagevivePromoId = typeof req.body?.pagevivePromoId === 'string' ? req.body.pagevivePromoId : ''
  const espace = typeof req.body?.espace === 'string' ? req.body.espace : ''
  if (!pagevivePromoId || !espace) throw new AppError('Promo et espace Page vive requis.', 400)

  const promos = await listerPromos(cleRequise(req))
  const choix = trouver(promos, pagevivePromoId, espace)
  if (!choix) throw new NotFoundError("Cet espace n'est pas parmi ceux de ta clé Page vive.")
  return {
    liaison: model.setLiaison(promoId, {
      teacherId:        enseignantId(req),
      pagevivePromoId:  choix.promo.id,
      pagevivePromoNom: choix.promo.nom,
      espace:           choix.espace.nom,
      espaceTitre:      choix.espace.titre,
    }),
  }
}))

router.delete('/liaisons/:promoId', promoAdmin, route((req) => {
  model.deleteLiaison(Number(req.params.promoId))
  return { liaison: null }
}))

module.exports = router
