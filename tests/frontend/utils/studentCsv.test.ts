/**
 * Lecture d'un CSV d'etudiants (src/preload/studentCsv.ts), partagee par le
 * preload et le shim web : les cles envoyees au serveur sont les noms de
 * colonnes, comme bulkImportStudents les attend.
 */
import { describe, it, expect } from 'vitest'
import { parseStudentCsv } from '../../../src/preload/studentCsv'

describe('parseStudentCsv', () => {
  it('lit le format documente (point-virgule, mot de passe facultatif)', () => {
    const res = parseStudentCsv('name;email;password\nJean Dupont;jean@viacesi.fr;secret\nMarie Martin;marie@viacesi.fr;\n')
    expect(res).toEqual({ ok: true, rows: [
      { name: 'Jean Dupont', email: 'jean@viacesi.fr', password: 'secret' },
      { name: 'Marie Martin', email: 'marie@viacesi.fr', password: '' },
    ] })
  })

  it('accepte la virgule, les guillemets, le BOM et les fins de ligne Windows', () => {
    const res = parseStudentCsv('\uFEFF"Nom","Mail"\r\n"Lina Testeur","lina@viacesi.fr"\r\n\r\n')
    expect(res).toEqual({ ok: true, rows: [{ nom: 'Lina Testeur', mail: 'lina@viacesi.fr' }] })
  })

  it('choisit le separateur sur l\'en-tete, pas sur le reste du fichier', () => {
    // Un ; dans une donnee ne doit pas faire basculer un fichier a virgules.
    const res = parseStudentCsv('name,email\nJean;Dupont,jean@viacesi.fr')
    expect(res.ok && res.rows[0].email).toBe('jean@viacesi.fr')
  })

  it('refuse un fichier sans ligne de donnees', () => {
    expect(parseStudentCsv('name;email\n').ok).toBe(false)
    expect(parseStudentCsv('').ok).toBe(false)
  })

  it('refuse un fichier sans colonnes name et email reconnues', () => {
    const res = parseStudentCsv('Jean Dupont;jean@viacesi.fr\nMarie Martin;marie@viacesi.fr')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/name;email/)
  })
})
