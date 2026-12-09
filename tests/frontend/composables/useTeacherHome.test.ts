import { describe, it, expect } from 'vitest'
import { buildTodo, homeKpis, upcoming, shortWhen } from '@/composables/useTeacherHome'
import type { GanttRow } from '@/composables/useDashboardTeacher'

// Mercredi 9 décembre 2026, 10 h, heure locale.
const NOW = new Date(2026, 11, 9, 10, 0).getTime()
const H = 3_600_000
const DAY = 24 * H

let nextId = 1
function row(over: Partial<GanttRow> = {}): GanttRow {
  return {
    id: nextId++,
    title: 'Devoir',
    deadline: new Date(NOW + 5 * DAY).toISOString(),
    start_date: null,
    type: 'livrable',
    published: 1,
    category: null,
    channel_name: 'general',
    channel_id: 1,
    promo_name: 'CPI A2',
    promo_color: '#888',
    promo_id: 1,
    depots_count: 0,
    ungraded_count: 0,
    students_total: 20,
    requires_submission: 1,
    ...over,
  }
}

describe('buildTodo', () => {
  it('propose de corriger les rendus sans note', () => {
    const r = row({ title: 'Rapport', deadline: new Date(NOW - 2 * DAY).toISOString(), depots_count: 18, ungraded_count: 12 })
    const [t] = buildTodo([r], NOW)
    expect(t.kind).toBe('corriger')
    expect(t.verb).toBe('Corriger')
    expect(t.meta).toBe('12 rendus sans note')
    expect(t.action).toBe('Corriger')
  })

  it('propose de publier un brouillon dont l’échéance approche', () => {
    const r = row({ published: 0, deadline: new Date(NOW + 2 * DAY).toISOString() })
    const [t] = buildTodo([r], NOW)
    expect(t.kind).toBe('publier')
    expect(t.action).toBe('Publier')
    expect(t.meta).toMatch(/^Brouillon, échéance /)
  })

  it('ignore un brouillon lointain ou déjà échu', () => {
    const loin = row({ published: 0, deadline: new Date(NOW + 20 * DAY).toISOString() })
    const echu = row({ published: 0, deadline: new Date(NOW - DAY).toISOString() })
    expect(buildTodo([loin, echu], NOW)).toEqual([])
  })

  it('signale peu de rendus à moins de 3 jours de l’échéance', () => {
    const r = row({ deadline: new Date(NOW + DAY).toISOString(), depots_count: 4, students_total: 20 })
    const [t] = buildTodo([r], NOW)
    expect(t.kind).toBe('rendus')
    expect(t.meta).toMatch(/^4 rendus sur 20, échéance /)
  })

  it('ne signale rien quand la moitié des rendus est arrivée', () => {
    const r = row({ deadline: new Date(NOW + DAY).toISOString(), depots_count: 10, students_total: 20 })
    expect(buildTodo([r], NOW)).toEqual([])
  })

  it('annonce un CCTL ou une soutenance de la semaine, sans rendu attendu', () => {
    const r = row({ type: 'soutenance', requires_submission: 0, deadline: new Date(NOW + 3 * DAY).toISOString() })
    const [t] = buildTodo([r], NOW)
    expect(t.kind).toBe('evenement')
    expect(t.verb).toBe('Préparer')
    expect(t.meta).toMatch(/^Soutenance, /)
  })

  it('trie du plus urgent au moins urgent', () => {
    const corrigerAncien = row({ deadline: new Date(NOW - 10 * DAY).toISOString(), ungraded_count: 3 })
    const brouillon      = row({ published: 0, deadline: new Date(NOW + 6 * DAY).toISOString() })
    const peuDeRendus    = row({ deadline: new Date(NOW + 2 * DAY).toISOString(), depots_count: 1 })
    const keys = buildTodo([brouillon, peuDeRendus, corrigerAncien], NOW).map(t => t.kind)
    expect(keys).toEqual(['corriger', 'rendus', 'publier'])
  })
})

describe('homeKpis', () => {
  it('compte les rendus sans note et le taux de rendu des devoirs échus', () => {
    const k = homeKpis([
      row({ deadline: new Date(NOW - DAY).toISOString(), depots_count: 15, students_total: 20, ungraded_count: 5 }),
      row({ deadline: new Date(NOW - 2 * DAY).toISOString(), depots_count: 5, students_total: 20, ungraded_count: 0 }),
      // À venir : n'entre pas dans le taux.
      row({ deadline: new Date(NOW + DAY).toISOString(), depots_count: 1, students_total: 20, ungraded_count: 1 }),
      // Brouillon : ignoré.
      row({ published: 0, deadline: new Date(NOW - DAY).toISOString(), depots_count: 0, ungraded_count: 9 }),
    ], NOW)
    expect(k.aCorriger).toBe(6)
    expect(k.devoirsACorriger).toBe(2)
    expect(k.rendus).toBe(20)
    expect(k.attendus).toBe(40)
    expect(k.tauxRendu).toBe(50)
  })

  it('exclut les examens en salle du taux de rendu', () => {
    const k = homeKpis([
      row({ type: 'cctl', requires_submission: 0, deadline: new Date(NOW - DAY).toISOString(), students_total: 20 }),
    ], NOW)
    expect(k.tauxRendu).toBeNull()
  })

  it('donne la prochaine échéance publiée', () => {
    const proche = row({ title: 'Proche', deadline: new Date(NOW + DAY).toISOString() })
    const k = homeKpis([
      row({ title: 'Loin', deadline: new Date(NOW + 9 * DAY).toISOString() }),
      proche,
      row({ title: 'Brouillon', published: 0, deadline: new Date(NOW + H).toISOString() }),
    ], NOW)
    expect(k.prochaine?.title).toBe('Proche')
  })
})

describe('upcoming', () => {
  it('garde les devoirs publiés des 14 prochains jours, triés', () => {
    const a = row({ title: 'A', deadline: new Date(NOW + 10 * DAY).toISOString() })
    const b = row({ title: 'B', deadline: new Date(NOW + DAY).toISOString() })
    const c = row({ title: 'C', deadline: new Date(NOW + 20 * DAY).toISOString() })
    const d = row({ title: 'D', deadline: new Date(NOW - DAY).toISOString() })
    expect(upcoming([a, b, c, d], NOW).map(r => r.title)).toEqual(['B', 'A'])
  })
})

describe('shortWhen', () => {
  const now = new Date(NOW)
  it('dit aujourd’hui et demain', () => {
    expect(shortWhen(new Date(2026, 11, 9, 14, 0).toISOString(), now)).toBe("aujourd'hui, 14 h")
    expect(shortWhen(new Date(2026, 11, 10, 23, 59).toISOString(), now)).toBe('demain, 23 h 59')
  })
  it('donne le jour de la semaine dans les 7 jours', () => {
    expect(shortWhen(new Date(2026, 11, 11, 10, 0).toISOString(), now)).toBe('ven. 10 h')
  })
  it('donne la date au-delà', () => {
    expect(shortWhen(new Date(2026, 11, 21, 9, 30).toISOString(), now)).toBe('21 déc., 9 h 30')
  })
})
