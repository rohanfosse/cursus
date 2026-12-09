/**
 * Description d'un devoir sur la carte de l'etudiant : texte echappe, **gras**,
 * retours a la ligne, et adresses http(s) cliquables (etape C7). Le resultat
 * va dans un v-html : tout ce qui vient de l'enseignant est echappe.
 */

function echapper(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const ADRESSE = /\bhttps?:\/\/[^\s<>"]+/g
/** Ponctuation qui termine la phrase, pas l'adresse. */
const FIN = /[.,;:!?'*]+$/

/** Coupe la ponctuation finale ; une parenthese fermante sans ouvrante aussi. */
function nettoyer(brute: string): string {
  let url = brute
  for (;;) {
    const avant = url
    url = url.replace(FIN, '')
    if (url.endsWith(')') && !url.includes('(')) url = url.slice(0, -1)
    if (url === avant) return url
  }
}

/** Texte brut -> HTML : les adresses deviennent des liens ouverts hors de Cursus. */
export function lierLesAdresses(texte: string): string {
  let html = ''
  let depuis = 0
  for (const m of texte.matchAll(ADRESSE)) {
    const url = nettoyer(m[0])
    if (!url.replace(/^https?:\/\//, '')) continue
    const debut = m.index ?? 0
    html += echapper(texte.slice(depuis, debut))
    const sur = echapper(url)
    html += `<a href="${sur}" target="_blank" rel="noopener noreferrer">${sur}</a>`
    depuis = debut + url.length
  }
  return html + echapper(texte.slice(depuis))
}

export function formaterDescription(texte: string): string {
  return lierLesAdresses(texte)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\r?\n/g, '<br>')
}
