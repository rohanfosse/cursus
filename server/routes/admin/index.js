/**
 * Routes admin - Point d'entree, monte tous les sous-routeurs sous /api/admin
 *
 * Deux niveaux d'acces :
 *   - requireAdmin       : teacher + admin  (modules promo)
 *   - requireSystemAdmin : admin uniquement  (modules systeme)
 */
const router = require('express').Router()

const { hasRole, isSystemAdmin } = require('../../permissions')

// ── Middleware : acces reserve aux enseignants et admins (modules promo) ─────
function requireAdmin(req, res, next) {
  if (!hasRole(req.user?.type, 'teacher')) {
    return res.status(403).json({ ok: false, error: 'Accès réservé aux enseignants.' })
  }
  next()
}

// ── Middleware : acces reserve a l'administrateur systeme ────────────────────
function requireSystemAdmin(req, res, next) {
  if (!isSystemAdmin(req.user?.type)) {
    return res.status(403).json({ ok: false, error: 'Accès réservé à l\'administrateur système.' })
  }
  next()
}

// ── Endpoint /me : expose le role de l'utilisateur au frontend ───────────────
router.get('/me', requireAdmin, (req, res) => {
  res.json({
    ok: true,
    data: { id: req.user.id, name: req.user.name, type: req.user.type },
  })
})

// ── Lecture des modules : tout utilisateur connecte (authMiddleware sur /api) ─
// Declaree avant les router.use(requireAdmin, ...) ci-dessous, qui refusent
// toute requete etudiante qui les traverse. Sans elle, l'appli etudiante ne
// savait pas qu'un module etait coupe et affichait tout (dont les Jeux, pourtant
// desactives par defaut).
const { settingsRead, modulesRead, modulesMetaRead } = require('./settings-read')
router.get('/modules', modulesRead)

// ── Routes promo (teacher + admin) ───────────────────────────────────────────
router.use(requireAdmin, require('./monitor'))
router.use(requireAdmin, require('./stats'))
router.use(requireAdmin, require('./users'))
router.use(requireAdmin, require('./moderation'))
router.use(requireAdmin, require('./scheduled'))
router.use(requireAdmin, require('./import'))
router.use(requireAdmin, require('./feedback'))
router.use(requireAdmin, require('./smtp'))

// ── Config lecture : accessible aux responsables (lecture seule banner) ────────────
router.get('/config', requireAdmin, settingsRead)
router.get('/modules/meta', requireAdmin, modulesMetaRead)

// ── Routes systeme (admin uniquement) ────────────────────────────────────────
router.use(requireSystemAdmin, require('./security'))
router.use(requireSystemAdmin, require('./maintenance'))
router.use(requireSystemAdmin, require('./deploy'))
router.use(requireSystemAdmin, require('./sessions'))
router.use(requireSystemAdmin, require('./settings'))
router.use(requireSystemAdmin, require('./audit'))

module.exports = router
