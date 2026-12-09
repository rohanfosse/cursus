/**
 * Date d'échéance lisible pour un message : « mercredi 16 décembre à 23 h 59 ».
 *
 * Les deadlines sont stockées comme l'enseignant les a saisies, en heure
 * locale sans fuseau (« 2026-12-16T23:59:00 »). Le serveur tourne en UTC :
 * passer par new Date() décalerait l'heure. On lit donc les composantes
 * telles quelles ; une date avec fuseau explicite (Z, +01:00) est convertie
 * en heure de Paris.
 */
const JOUR = { weekday: 'long', day: 'numeric', month: 'long' }

function heure(h, m) {
  return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`
}

function formaterEcheance(deadline) {
  if (!deadline) return ''
  const s = String(deadline)
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s
    const jour = d.toLocaleDateString('fr-FR', { ...JOUR, timeZone: 'Europe/Paris' })
    const [h, m] = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).split(':')
    return `${jour} à ${heure(h, m)}`
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s)
  if (!m) return s
  const jour = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('fr-FR', { ...JOUR, timeZone: 'UTC' })
  return m[4] ? `${jour} à ${heure(m[4], m[5])}` : jour
}

module.exports = { formaterEcheance }
