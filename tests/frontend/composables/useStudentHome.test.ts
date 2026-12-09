import { describe, it, expect } from 'vitest'
import { buildWeek, weekSummary } from '@/composables/useStudentHome'
import type { Devoir } from '@/types'

// Mercredi 9 décembre 2026, 10 h, heure locale.
const NOW = new Date(2026, 11, 9, 10, 0).getTime()

let nextId = 1
function devoir(at: Date, over: Partial<Devoir> = {}): Devoir {
  return {
    id: nextId++,
    title: 'Devoir',
    description: null,
    deadline: at.toISOString(),
    type: 'livrable',
    category: null,
    depot_id: null,
    requires_submission: 1,
    ...over,
  } as Devoir
}

describe('buildWeek', () => {
  it('regroupe les 7 prochains jours par jour, dans l’ordre', () => {
    const w = buildWeek([
      devoir(new Date(2026, 11, 11, 10, 0), { title: 'Vendredi' }),
      devoir(new Date(2026, 11, 9, 23, 59), { title: 'Ce soir' }),
      devoir(new Date(2026, 11, 10, 8, 0), { title: 'Demain' }),
      devoir(new Date(2026, 11, 20, 8, 0), { title: 'Trop loin' }),
    ], NOW)
    expect(w.days.map(d => d.label)).toEqual(["Aujourd'hui", 'Demain', 'Vendredi 11 décembre'])
    expect(w.days[0].items[0].devoir.title).toBe('Ce soir')
    expect(w.days[0].items[0].meta).toBe('Livrable, 23 h 59')
  })

  it('dit ce qui est attendu : rendre, déjà rendu, ou examen en salle', () => {
    const w = buildWeek([
      devoir(new Date(2026, 11, 10, 12, 0), { title: 'À rendre' }),
      devoir(new Date(2026, 11, 10, 13, 0), { title: 'Rendu', depot_id: 42 }),
      devoir(new Date(2026, 11, 10, 14, 0), { title: 'Partiel', type: 'cctl', requires_submission: 0, room: 'B204' }),
    ], NOW)
    const items = w.days[0].items
    expect(items.map(i => i.kind)).toEqual(['rendre', 'rendu', 'salle'])
    expect(items[2].meta).toBe('CCTL, 14 h, salle B204')
  })

  it('met à part les rendus en retard du dernier mois', () => {
    const w = buildWeek([
      devoir(new Date(2026, 11, 7, 23, 59), { title: 'Oublié' }),
      devoir(new Date(2026, 11, 7, 23, 59), { title: 'Rendu', depot_id: 3 }),
      devoir(new Date(2026, 10, 1, 23, 59), { title: 'Trop ancien' }),
      devoir(new Date(2026, 11, 8, 10, 0), { title: 'Examen passé', type: 'cctl', requires_submission: 0 }),
    ], NOW)
    expect(w.overdue.map(i => i.devoir.title)).toEqual(['Oublié'])
    expect(w.overdue[0].meta).toBe('Livrable, échéance lundi 7 décembre')
    expect(w.days).toEqual([])
  })
})

describe('weekSummary', () => {
  it('compte les rendus de la semaine et les retards', () => {
    const w = buildWeek([
      devoir(new Date(2026, 11, 10, 12, 0)),
      devoir(new Date(2026, 11, 11, 12, 0)),
      devoir(new Date(2026, 11, 11, 13, 0), { depot_id: 1 }),
      devoir(new Date(2026, 11, 8, 12, 0)),
    ], NOW)
    expect(weekSummary(w)).toBe('2 devoirs à rendre cette semaine, 1 en retard.')
  })

  it('le dit quand il n’y a rien à rendre', () => {
    expect(weekSummary(buildWeek([], NOW))).toBe('Rien à rendre cette semaine.')
  })
})
