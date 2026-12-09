/**
 * Apercu des classeurs Excel (utils/xlsxPreview) sur un vrai .xlsx : texte,
 * nombres, date, cellules et ligne vides, tentative d'injection HTML, et une
 * seconde feuille qui ne doit pas apparaitre.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { xlsxToHtmlTable, formatCell, rowsToHtmlTable } from '@/utils/xlsxPreview'

function fixture(): ArrayBuffer {
  const buf = readFileSync(resolve(__dirname, '../fixtures/apercu.xlsx'))
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
}

describe('xlsxToHtmlTable', () => {
  it('rend la premiere feuille en tableau, valeurs echappees', async () => {
    const html = await xlsxToHtmlTable(fixture())
    expect(html.startsWith('<table><tr><td>Nom</td><td>Note</td><td>Date</td><td>Commentaire</td></tr>')).toBe(true)
    expect(html).toContain('<td>Ada Lovelace</td><td>18.5</td><td>09/12/2026</td>')
    expect(html).toContain('Très bien &amp; &lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('ne doit pas apparaitre')
  })

  it('garde les cellules vides a leur place et omet la ligne vide', async () => {
    const html = await xlsxToHtmlTable(fixture())
    expect(html).toContain('<tr><td>Alan Turing</td><td></td><td></td><td>absent</td></tr>')
    expect(html.match(/<tr>/g)).toHaveLength(4)
  })
})

describe('formatCell', () => {
  it('formate dates, booleens et vides', () => {
    expect(formatCell(new Date(Date.UTC(2026, 11, 9)))).toBe('09/12/2026')
    expect(formatCell(new Date(Date.UTC(2026, 11, 9, 14, 30)))).toContain('14:30')
    expect(formatCell(true)).toBe('VRAI')
    expect(formatCell(null)).toBe('')
    expect(formatCell(0)).toBe('0')
  })

  it('rowsToHtmlTable sur un tableau vide', () => {
    expect(rowsToHtmlTable([])).toBe('<table></table>')
  })
})
