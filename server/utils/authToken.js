// ─── Verification centralisee des JWT utilisateur ─────────────────────────────
// Tous les points d'entree authentifies (HTTP, /uploads, Socket.io)
// passent par verifyUserToken. Un jeton n'est accepte que s'il porte une
// identite emise par /auth/login ou /auth/refresh : id entier + type connu.
//
// Pourquoi : les autorisations (requirePromo, assertMessageAccess...) traitent
// "pas etudiant" comme "enseignant". Un jeton signe avec le bon secret mais
// sans `type` (ex. ancien jeton demo) passait donc partout comme un prof.
//
// Les jetons du mode demo sont signes avec un secret derive (demoSecret) :
// meme en retirant le prefixe `demo-`, ils ne valident plus cote production.
const crypto = require('crypto')
const jwt    = require('jsonwebtoken')
const { ROLE_LEVELS } = require('../permissions')

const ALGORITHMS = ['HS256']

/**
 * Verifie un JWT utilisateur et retourne son payload.
 * Leve une JsonWebTokenError (ou TokenExpiredError) si invalide.
 * @param {string} token
 * @param {string} secret
 */
function verifyUserToken(token, secret) {
  const payload = jwt.verify(token, secret, { algorithms: ALGORITHMS })
  if (
    !payload ||
    typeof payload !== 'object' ||
    payload.scope !== undefined ||
    !Number.isInteger(payload.id) ||
    !Object.prototype.hasOwnProperty.call(ROLE_LEVELS, payload.type)
  ) {
    throw new jwt.JsonWebTokenError('Jeton utilisateur invalide')
  }
  return payload
}

// ── Jeton de fichier ─────────────────────────────────────────────────────────
// Les <img src>, liens et ouvertures dans le navigateur ne peuvent pas porter
// d'en-tete Authorization. Plutot que d'y mettre le jeton de session (qui
// finirait dans l'historique, les journaux, les liens copies), le client
// demande un jeton court, signe avec un secret derive et limite a la lecture
// des fichiers (scope 'files', refuse par verifyUserToken).
const FILE_TOKEN_TTL_S = 60 * 60

function fileSecret(secret) {
  return crypto.createHmac('sha256', String(secret)).update('cursus:file-token:v1').digest('hex')
}

/** @returns {{ token: string, expiresAt: number }} expiresAt en ms */
function signFileToken(user, secret) {
  const token = jwt.sign(
    { id: user.id, type: user.type, promo_id: user.promo_id ?? null, scope: 'files' },
    fileSecret(secret),
    { algorithm: 'HS256', expiresIn: FILE_TOKEN_TTL_S },
  )
  return { token, expiresAt: Date.now() + FILE_TOKEN_TTL_S * 1000 }
}

function verifyFileToken(token, secret) {
  const payload = jwt.verify(token, fileSecret(secret), { algorithms: ALGORITHMS })
  if (
    !payload ||
    typeof payload !== 'object' ||
    payload.scope !== 'files' ||
    !Number.isInteger(payload.id) ||
    !Object.prototype.hasOwnProperty.call(ROLE_LEVELS, payload.type)
  ) {
    throw new jwt.JsonWebTokenError('Jeton de fichier invalide')
  }
  return payload
}

/**
 * Secret dedie aux jetons du mode demo, derive du secret principal.
 * @param {string} secret
 */
function demoSecret(secret) {
  return crypto.createHmac('sha256', String(secret)).update('cursus:demo-token:v1').digest('hex')
}

module.exports = { verifyUserToken, demoSecret, signFileToken, verifyFileToken, FILE_TOKEN_TTL_S, ALGORITHMS }
