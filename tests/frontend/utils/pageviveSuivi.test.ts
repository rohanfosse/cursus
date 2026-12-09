/**
 * Calculs de l'onglet Page vive du tableau de bord (C6).
 */
import { describe, it, expect } from 'vitest'
import type { PageviveSeance } from '@/types'
import {
  pourcent, chronologique, resumer, pointsDeCourbe, morceaux, trace, aire,
  plusProche, datesALEcrire, proportions, type Cadre,
} from '@/utils/pageviveSuivi'

const seance = (date: string, taux: number | null, participants = 10): PageviveSeance =>
  ({ date, titre: `Quiz ${date}`, quizId: null, participants, taux, xp: null, aRevoir: [] })

// Page vive : plus recentes d'abord.
const SEANCES = [
  seance('2026-12-01T09:00:00.000Z', 0.72, 18),
  seance('2026-11-24T09:00:00.000Z', null, 12),
  seance('2026-11-17T09:00:00.000Z', 0.5, 20),
  seance('2026-11-10T09:00:00.000Z', 0.4, 16),
]
const CADRE: Cadre = { largeur: 340, hauteur: 140, gauche: 20, droite: 20, haut: 10, bas: 30 }

describe('pourcent', () => {
  it('arrondi, espace fine insecable ; inconnu : tiret', () => {
    expect(pourcent(0.724)).toBe('72 %')
    expect(pourcent(1)).toBe('100 %')
    expect(pourcent(null)).toBe('-')
    expect(pourcent(undefined)).toBe('-')
  })
})

describe('resumer', () => {
  it('derniere seance, moyenne des taux connus, participants moyens', () => {
    const r = resumer(SEANCES)
    expect(r.derniere?.date).toBe('2026-12-01T09:00:00.000Z')
    expect(r.avecTaux).toBe(3)
    expect(r.reussiteMoyenne).toBeCloseTo((0.72 + 0.5 + 0.4) / 3)
    expect(r.participantsMoyens).toBe(17)
  })

  it('aucune seance : rien a afficher', () => {
    expect(resumer([])).toEqual({ derniere: null, reussiteMoyenne: null, avecTaux: 0, participantsMoyens: null })
  })
})

describe('courbe', () => {
  const points = pointsDeCourbe(chronologique(SEANCES), CADRE)

  it('ordre chronologique, de gauche a droite sur la largeur utile', () => {
    expect(points.map((p) => p.seance.date.slice(5, 10))).toEqual(['11-10', '11-17', '11-24', '12-01'])
    expect(points.map((p) => p.x)).toEqual([20, 120, 220, 320])
  })

  it('100 % en haut, 0 % sur la ligne de base ; taux inconnu sans y', () => {
    // hauteur utile 100 : 0,4 -> 10 + 60
    expect(points[0].y).toBeCloseTo(70)
    expect(points[2].y).toBeNull()
    expect(pointsDeCourbe([seance('2026-12-01T00:00:00Z', 1)], CADRE)[0]).toMatchObject({ x: 170, y: 10 })
  })

  it('la courbe s interrompt sur un taux inconnu', () => {
    const m = morceaux(points)
    expect(m).toHaveLength(2)
    expect(m[0]).toHaveLength(2)
    expect(m[1]).toHaveLength(1)
    expect(trace(m[0])).toBe('M20.0,70.0 L120.0,60.0')
    expect(aire(m[0], 110)).toBe('M20.0,70.0 L120.0,60.0 L120.0,110 L20.0,110 Z')
    expect(aire(m[1], 110)).toBe('')
  })

  it('le reticule se cale sur la seance la plus proche', () => {
    expect(plusProche(points, 0)).toBe(0)
    expect(plusProche(points, 175)).toBe(2)
    expect(plusProche(points, 999)).toBe(3)
  })

  it('dates sous l axe : bornes, et le milieu s il y a la place', () => {
    expect(datesALEcrire(0, 500)).toEqual([])
    expect(datesALEcrire(1, 500)).toEqual([0])
    expect(datesALEcrire(4, 500)).toEqual([0, 3])
    expect(datesALEcrire(9, 500)).toEqual([0, 4, 8])
    expect(datesALEcrire(9, 200)).toEqual([0, 8])
  })
})

describe('proportions', () => {
  it('la plus longue barre vaut 1 ; tout a zero : barres vides', () => {
    expect(proportions([5, 8, 3, 1])).toEqual([5 / 8, 1, 3 / 8, 1 / 8])
    expect(proportions([0, 0])).toEqual([0, 0])
  })
})
