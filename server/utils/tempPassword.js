// ─── Mot de passe temporaire (comptes crees par import ou par un enseignant) ──
// crypto.randomInt tire sans biais, contrairement a `octet % taille` : les
// premiers caracteres d'un alphabet de 56 sortaient plus souvent que les autres.
const { randomInt } = require('crypto')

const UPPER   = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // sans I ni O (lisibilite)
const LOWER   = 'abcdefghjkmnpqrstuvwxyz'  // sans i, l ni o
const DIGITS  = '23456789'                 // sans 0 ni 1
const SPECIAL = '!@#$%&*'
const ALL     = UPPER + LOWER + DIGITS + SPECIAL

const pick = (alphabet) => alphabet[randomInt(alphabet.length)]

/**
 * 12 caracteres, au moins une majuscule, une minuscule, un chiffre et un
 * caractere special : conforme a validatePasswordStrength.
 * @param {number} [length=12]
 * @returns {string}
 */
function generateTempPassword(length = 12) {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SPECIAL)]
  while (chars.length < length) chars.push(pick(ALL))
  // Fisher-Yates : les caracteres obligatoires ne restent pas en tete
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

module.exports = { generateTempPassword }
