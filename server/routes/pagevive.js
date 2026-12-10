// ─── Liaison avec Page vive (etape C3 du pont) ──────────────────────────────
//
//   GET    /api/pagevive/cle                cle de l'enseignant (debut, date ; jamais la cle)
//   PUT    /api/pagevive/cle                { cle } : verifiee aupres de Page vive puis gardee chiffree
//   DELETE /api/pagevive/cle                retire la cle et ses liaisons
//   GET    /api/pagevive/promos             promos et espaces Page vive de l'enseignant
//   GET    /api/pagevive/liaisons/:promoId  liaison d'une promo Cursus
//   PUT    /api/pagevive/liaisons/:promoId  { pagevivePromoId, espace }
//   DELETE /api/pagevive/liaisons/:promoId
//   POST   /api/pagevive/laissez-passer      { promoId? } : ouvre l'espace de la promo (C4)
//   GET    /api/pagevive/espace?promoId=     adresse directe de l'espace, pour la vue prof (equipe)
//   GET    /api/pagevive/partie?promoId=     quiz en cours dans la promo (C5)
//   GET    /api/pagevive/suivi/:promoId      seances et point de la semaine (C6, equipe)
//   GET    /api/pagevive/recherche?q=        chapitres et exercices a rattacher a un devoir (C7)
//
// La cle et les liaisons sont reservees aux enseignants ; une liaison se gere
// par un enseignant responsable de la promo (teacher_promos), comme le reste
// de la promo. Le laissez-passer et la partie en cours sont ouverts a tous les
// membres de la promo ; le suivi, a l'equipe de la promo (des agregats
// seulement, lus avec la cle de la liaison).
const router = require('express').Router()
const { requireRole, requirePromoAdmin, requirePromoMember, promoFromParam } = require('../middleware/authorize')
const wrap = require('../utils/wrap')
const { AppError, NotFoundError } = require('../utils/errors')
const { getDb } = require('../db/connection')
const model = require('../db/models/pagevive')
const {
  PageviveError, listerPromos, demanderLaissezPasser, listerSeances, lirePoint, chercherContenus, site,
} = require('../services/pagevive')
const { partieDe } = require('../services/pagevivePartie')

// Format annonce par Page vive : pv_ et 32 octets en base64url. Borne large
// pour ne pas refuser une cle si la longueur change.
const FORMAT_CLE = /^pv_[A-Za-z0-9_-]{20,200}$/

const enseignantId = (req) => Math.abs(Number(req.user.id))

/**
 * Erreur de Page vive -> statut et message.
 * @param {'cle'|'cle-neuve'|'liaison'} contexte cle de l'enseignant qui
 *   appelle, cle qu'il vient de coller, ou liaison d'une promo (eleves compris).
 */
function traduire(err, contexte) {
  switch (err.code) {
    case 'cle-invalide':
      if (contexte === 'cle-neuve') return { status: 400, error: 'Page vive refuse cette clé. Vérifiez-la, ou créez-en une autre dans Page vive.' }
      if (contexte === 'liaison') return { status: 409, error: "La liaison de cette promo avec Page vive ne marche plus : l'enseignant qui l'a faite doit renouveler sa clé." }
      return { status: 409, error: "Votre clé Page vive n'est plus acceptée : remplacez-la dans Réglages, Intégrations." }
    case 'introuvable':
      if (contexte === 'liaison') return { status: 404, error: "L'espace Page vive de cette promo n'existe plus : elle doit être reliée à nouveau." }
      return { status: 404, error: 'Introuvable dans Page vive.' }
    case 'trop-de-requetes':
      return { status: 429, error: 'Page vive est très sollicité, réessayez dans un instant.' }
    default:
      // wrap() remplace tout message 5xx par « Erreur interne » : la panne de
      // Page vive doit rester lisible, d'ou ce traitement a part.
      return { status: 502, error: 'Page vive ne répond pas, réessayez dans un moment.' }
  }
}

/** Comme wrap(), plus les erreurs de Page vive. */
function route(fn, { contexte = 'cle' } = {}) {
  return async (req, res) => {
    try {
      res.json({ ok: true, data: await fn(req) })
    } catch (err) {
      if (err instanceof PageviveError) {
        const { status, error } = traduire(err, contexte)
        return res.status(status).json({ ok: false, error })
      }
      return wrap(() => { throw err })(req, res)
    }
  }
}

function cleRequise(req) {
  const cle = model.getCle(enseignantId(req))
  if (!cle) throw new AppError("Ajoutez d'abord votre clé Page vive dans Réglages, Intégrations.", 409)
  return cle
}

/** La promo et l'espace existent-ils parmi ceux que la cle ouvre ? */
function trouver(promos, pagevivePromoId, espace) {
  const promo = promos.find((p) => p.id === pagevivePromoId)
  const esp = promo?.espaces.find((e) => e.nom === espace)
  return promo && esp ? { promo, espace: esp } : null
}

// ── Laissez-passer : ouvrir l'espace de sa promo (tous les membres) ─────────

/**
 * Promo visee : pour un etudiant, celle de la base (son jeton peut dater d'avant
 * un changement de promo, et le laissez-passer ouvre l'espace de la promo) ;
 * pour l'equipe, celle demandee, dont il doit etre membre.
 */
function membreDeLaPromo(req, res, next) {
  const student = req.user?.type === 'student'
  const promoId = student
    ? getDb().prepare('SELECT promo_id FROM students WHERE id = ?').get(req.user.id)?.promo_id ?? null
    : Number(req.body?.promoId ?? req.query?.promoId) || null
  if (!promoId) return res.status(400).json({ ok: false, error: 'Promotion requise.' })
  req.pagevivePromoId = promoId
  if (student) return next()
  return requirePromoMember(() => promoId)(req, res, next)
}

router.post('/laissez-passer', membreDeLaPromo, route(async (req) => {
  const liaison = model.getLiaison(req.pagevivePromoId)
  const cle = liaison ? model.getCle(liaison.enseignantId) : null
  if (!liaison || !cle) return { reliee: false, site: site() }
  const passe = await demanderLaissezPasser(cle, liaison.espace)
  return { reliee: true, url: passe.url, expireLe: passe.expireLe, espaceTitre: liaison.espaceTitre, site: site() }
}, { contexte: 'liaison' }))

// ── Espace de la promo en prof (equipe) : adresse directe, sans laissez-passer ─
// Page vive montre l'espace en prof a son proprietaire connecte (ses cookies),
// pas a un laissez-passer anonyme. L'application ouvre donc l'espace lui-meme ;
// la connexion a Page vive se fait dans le panneau (views/PageviveView.vue).
// Rien ne part vers Page vive : la liaison suffit.
router.get('/espace', requireRole('ta'), membreDeLaPromo, route((req) => {
  const liaison = model.getLiaison(req.pagevivePromoId)
  if (!liaison) return { reliee: false, site: site() }
  return {
    reliee: true,
    espace: liaison.espace,
    espaceTitre: liaison.espaceTitre,
    url: `${site()}/espace/${encodeURIComponent(liaison.espace)}`,
    site: site(),
  }
}))

// ── Quiz en cours dans la promo (C5) : etat garde en memoire ───────────────
router.get('/partie', membreDeLaPromo, route((req) => ({
  partie: partieDe(req.pagevivePromoId),
  site: site(),
})))

// ── Suivi de la promo (C6) : seances et point de la semaine, pour l'equipe ──
router.get('/suivi/:promoId', requireRole('ta'), requirePromoMember(promoFromParam), route(async (req) => {
  const promoId = Number(req.params.promoId)
  promoCursusExiste(promoId)
  const liaison = model.getLiaison(promoId)
  const cle = liaison ? model.getCle(liaison.enseignantId) : null
  if (!liaison || !cle) return { reliee: false, site: site() }
  const [seances, point] = await Promise.all([
    listerSeances(cle, liaison.pagevivePromoId, 20),
    lirePoint(cle, liaison.espace),
  ])
  return {
    reliee: true,
    site: site(),
    espace: liaison.espace,
    espaceTitre: liaison.espaceTitre,
    pagevivePromoNom: liaison.pagevivePromoNom,
    seances,
    point,
  }
}, { contexte: 'liaison' }))

router.use(requireRole('teacher'))

// ── Cle de l'enseignant ─────────────────────────────────────────────────────
router.get('/cle', route((req) => ({ cle: model.getCleInfo(enseignantId(req)) })))

router.put('/cle', route(async (req) => {
  const cle = typeof req.body?.cle === 'string' ? req.body.cle.trim() : ''
  if (!FORMAT_CLE.test(cle)) {
    throw new AppError('Clé invalide : copiez-la depuis Page vive, elle commence par pv_.', 400)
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
}, { contexte: 'cle-neuve' }))

router.delete('/cle', route((req) => ({ liaisonsRetirees: model.deleteCle(enseignantId(req)) })))

// ── Recherche de contenus a rattacher a un devoir (C7, publique cote Page vive)
router.get('/recherche', route(async (req) => ({
  resultats: await chercherContenus(typeof req.query.q === 'string' ? req.query.q : ''),
})))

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
  if (!choix) throw new NotFoundError("Cet espace n'est pas parmi ceux de votre clé Page vive.")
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
