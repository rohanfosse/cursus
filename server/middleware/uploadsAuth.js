// ─── Acces aux fichiers servis sous /uploads ─────────────────────────────────
//
// Deux facons de s'authentifier :
//  - en-tete `Authorization: Bearer <jeton de session>` (appels programmes) ;
//  - `?ft=<jeton de fichier>` (utils/authToken.signFileToken) pour les
//    <img src>, liens et ouvertures dans le navigateur, qui ne peuvent pas
//    porter d'en-tete. Le jeton de session n'est jamais accepte dans l'URL.
// Ensuite canAccessUpload decide d'apres la portee du fichier.
const { verifyUserToken, verifyFileToken } = require('../utils/authToken')
const log = require('../utils/logger')

/** Utilisateur de l'en-tete ou du jeton de fichier ; null (et 401 envoye) sinon. */
function utilisateur(req, res, secret) {
  const header = req.headers.authorization?.replace('Bearer ', '')
  const fileToken = typeof req.query.ft === 'string' ? req.query.ft : null
  if (!header && !fileToken) { res.status(401).json({ ok: false, error: 'Non authentifié' }); return null }
  try {
    return header ? verifyUserToken(header, secret) : verifyFileToken(fileToken, secret)
  } catch {
    res.status(401).json({ ok: false, error: 'Token invalide' })
    return null
  }
}

/**
 * Meme authentification pour une route de lecture chargee par <img src> hors
 * /uploads (proxy des images d'apercu de lien) : pose req.user.
 */
function jetonDeFichierOuSession(secret) {
  return (req, res, next) => {
    const user = utilisateur(req, res, secret)
    if (!user) return
    req.user = user
    next()
  }
}

function uploadsAuth(secret) {
  return (req, res, next) => {
    const user = utilisateur(req, res, secret)
    if (!user) return

    // Les fichiers sans ligne dans `uploads` (anterieurs a la v92) restent
    // lisibles par tout utilisateur connecte : voir canAccessUpload.
    try {
      const filename = decodeURIComponent(req.path.replace(/^\/+/, '').split('/')[0] || '')
      if (filename) {
        const { canAccessUpload } = require('../db/models/uploads')
        if (!canAccessUpload(user, filename)) {
          return res.status(403).json({ ok: false, error: 'Accès refusé.' })
        }
      }
    } catch (err) {
      log.warn('uploads_scope_check_failed', { error: err.message, path: req.path })
      // Echec du controle : on refuse en production, on laisse passer en dev.
      if (process.env.NODE_ENV === 'production') {
        return res.status(500).json({ ok: false, error: 'Erreur lors de la verification.' })
      }
    }
    next()
  }
}

module.exports = uploadsAuth
module.exports.jetonDeFichierOuSession = jetonDeFichierOuSession
