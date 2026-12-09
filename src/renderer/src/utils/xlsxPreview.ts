/**
 * Apercu d'un classeur Excel : la premiere feuille en tableau HTML.
 *
 * read-excel-file (~25 Ko compresses, charge a la demande) remplace exceljs
 * (264 Ko compresses, et une faille sans correctif dans sa dependance
 * unzipper) : l'apercu n'a besoin que des valeurs des cellules.
 */
import { readSheet, type CellValue } from 'read-excel-file/browser'
import { escapeHtml } from '@/utils/html'

/** Texte affiche pour une cellule ; les dates Excel n'ont pas de fuseau (UTC). */
export function formatCell(value: CellValue | null | undefined): string {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) {
    const minuit = value.getUTCHours() === 0 && value.getUTCMinutes() === 0 && value.getUTCSeconds() === 0
    return minuit
      ? value.toLocaleDateString('fr-FR', { timeZone: 'UTC' })
      : value.toLocaleString('fr-FR', { timeZone: 'UTC' })
  }
  if (typeof value === 'boolean') return value ? 'VRAI' : 'FAUX'
  return String(value)
}

/** Lignes -> `<table>` ; les lignes entierement vides sont omises. */
export function rowsToHtmlTable(rows: readonly (readonly (CellValue | null | undefined)[])[]): string {
  const lignes = rows.filter(r => r.some(c => formatCell(c) !== ''))
  const html = ['<table>']
  for (const ligne of lignes) {
    html.push('<tr>')
    for (const cellule of ligne) html.push(`<td>${escapeHtml(formatCell(cellule))}</td>`)
    html.push('</tr>')
  }
  html.push('</table>')
  return html.join('')
}

/** Premiere feuille du classeur en tableau HTML (a passer ensuite a DOMPurify). */
export async function xlsxToHtmlTable(data: ArrayBuffer | Uint8Array): Promise<string> {
  // Une vue Uint8Array passe le controle ArrayBuffer.isView de read-excel-file
  // quel que soit le contexte d'origine (instanceof ArrayBuffer echoue d'un
  // contexte JS a l'autre, par exemple sous jsdom).
  const vue = data instanceof Uint8Array ? data : new Uint8Array(data)
  return rowsToHtmlTable(await readSheet(vue))
}
