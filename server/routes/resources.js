// ─── Routes ressources ────────────────────────────────────────────────────────
const router  = require('express').Router()
const { z }   = require('zod')
const queries = require('../db/index')
const { validate } = require('../middleware/validate')
const wrap    = require('../utils/wrap')
const { requireRole, requirePromo, promoFromTravail, requireResourceOwner } = require('../middleware/authorize')
const { estSurPagevive } = require('../services/pagevive')
const { getDb } = require('../db/connection')

const addResourceSchema = z.object({
  travail_id:  z.number().int().positive().optional(),
  travailId:   z.number().int().positive().optional(),
  type:        z.enum(['file', 'link']),
  name:        z.string().min(1).max(255),
  path_or_url: z.string().min(1).max(1000).optional(),
  pathOrUrl:   z.string().min(1).max(1000).optional(),
  category:    z.string().max(100).optional().default('autre'),
}).passthrough().transform(data => ({
  ...data,
  travailId:  data.travailId ?? data.travail_id,
  pathOrUrl:  data.pathOrUrl ?? data.path_or_url,
}))

router.get('/',      requirePromo(promoFromTravail), wrap((req) => queries.getRessources(Number(req.query.travailId))))
/**
 * Categorie « pagevive » : un lien vers Page vive, rien d'autre (la carte de
 * devoir de l'etudiant l'affiche comme chapitre ou exercice de Page vive).
 */
function lienPagevive(req, res, next) {
  if (req.body?.category !== 'pagevive') return next()
  if (req.body.type !== 'link' || !estSurPagevive(req.body.pathOrUrl)) {
    return res.status(400).json({ ok: false, error: 'Une ressource Page vive doit être un lien vers Page vive.' })
  }
  next()
}

/**
 * Un meme chapitre Page vive ne se rattache qu'une fois a un devoir : un second
 * envoi (double clic, liste relue en retard) ne cree pas de doublon.
 */
function dejaRattache({ travailId, pathOrUrl }) {
  return !!getDb().prepare(`
    SELECT 1 FROM channel_documents WHERE travail_id = ? AND category = 'pagevive' AND path_or_url = ?
    UNION ALL
    SELECT 1 FROM ressources WHERE travail_id = ? AND category = 'pagevive' AND path_or_url = ?
    LIMIT 1
  `).get(travailId, pathOrUrl, travailId, pathOrUrl)
}

router.post('/',     requireRole('teacher'), validate(addResourceSchema), lienPagevive, wrap((req) =>
  req.body.category === 'pagevive' && dejaRattache(req.body)
    ? { changes: 0, dejaRattache: true }
    : queries.addRessource(req.body)))
router.delete('/:id', requireRole('teacher'), requireResourceOwner, wrap((req) => queries.deleteRessource(Number(req.params.id))))

module.exports = router
