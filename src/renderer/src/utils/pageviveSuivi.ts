/**
 * Calculs de l'onglet Page vive du tableau de bord (etape C6) : resume des
 * seances, geometrie de la courbe de reussite, mise en forme. Sans Vue ni DOM,
 * pour etre testes.
 */
import type { PageviveSeance } from '@/types'

/** Espace fine insecable avant « % » (typographie francaise). */
const FINE = ' '

/** 0,72 -> « 72 % » ; null -> « - ». */
export function pourcent(t: number | null | undefined): string {
  return typeof t === 'number' ? `${Math.round(t * 100)}${FINE}%` : '-'
}

/** « 1 déc. » */
export function dateCourte(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

/** « lundi 1 décembre 2026 » (infobulle, titre accessible). */
export function dateLongue(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/** Page vive les rend des plus recentes aux plus anciennes : la courbe va dans l'autre sens. */
export function chronologique(seances: readonly PageviveSeance[]): PageviveSeance[] {
  return [...seances].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
}

export interface ResumeSeances {
  derniere: PageviveSeance | null
  /** Moyenne des taux connus (chaque seance compte pour une), ou null. */
  reussiteMoyenne: number | null
  /** Nombre de seances dont le taux est connu. */
  avecTaux: number
  participantsMoyens: number | null
}

export function resumer(seances: readonly PageviveSeance[]): ResumeSeances {
  const chrono = chronologique(seances)
  const taux = chrono.map((s) => s.taux).filter((t): t is number => typeof t === 'number')
  return {
    derniere: chrono[chrono.length - 1] ?? null,
    reussiteMoyenne: taux.length ? taux.reduce((a, b) => a + b, 0) / taux.length : null,
    avecTaux: taux.length,
    participantsMoyens: chrono.length
      ? Math.round(chrono.reduce((a, s) => a + s.participants, 0) / chrono.length)
      : null,
  }
}

export interface Cadre { largeur: number; hauteur: number; gauche: number; droite: number; haut: number; bas: number }

export interface PointDeCourbe {
  index: number
  x: number
  /** null : taux inconnu, la courbe s'interrompt. */
  y: number | null
  seance: PageviveSeance
}

/** Position de chaque seance (dans l'ordre chronologique) dans le cadre. */
export function pointsDeCourbe(chrono: readonly PageviveSeance[], c: Cadre): PointDeCourbe[] {
  const l = Math.max(0, c.largeur - c.gauche - c.droite)
  const h = Math.max(0, c.hauteur - c.haut - c.bas)
  const pas = chrono.length > 1 ? l / (chrono.length - 1) : 0
  return chrono.map((seance, index) => ({
    index,
    x: c.gauche + (chrono.length > 1 ? index * pas : l / 2),
    y: typeof seance.taux === 'number' ? c.haut + (1 - seance.taux) * h : null,
    seance,
  }))
}

/** Les morceaux de courbe entre deux taux inconnus (un point seul n'en fait pas). */
export function morceaux(points: readonly PointDeCourbe[]): { x: number; y: number }[][] {
  const out: { x: number; y: number }[][] = []
  let courant: { x: number; y: number }[] = []
  for (const p of points) {
    if (p.y === null) {
      if (courant.length) out.push(courant)
      courant = []
    } else {
      courant.push({ x: p.x, y: p.y })
    }
  }
  if (courant.length) out.push(courant)
  return out
}

/** Trace SVG d'un morceau ; et son aire jusqu'a la ligne de base. */
export function trace(m: readonly { x: number; y: number }[]): string {
  return m.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}
export function aire(m: readonly { x: number; y: number }[], base: number): string {
  if (m.length < 2) return ''
  return `${trace(m)} L${m[m.length - 1].x.toFixed(1)},${base} L${m[0].x.toFixed(1)},${base} Z`
}

/** Seance la plus proche d'une abscisse (le reticule se cale sur elle). */
export function plusProche(points: readonly PointDeCourbe[], x: number): number {
  let meilleur = 0
  for (const p of points) {
    if (Math.abs(p.x - x) < Math.abs(points[meilleur].x - x)) meilleur = p.index
  }
  return meilleur
}

/** Indices des dates a ecrire sous l'axe : premiere, derniere, et une au milieu s'il y a la place. */
export function datesALEcrire(n: number, largeurUtile: number): number[] {
  if (n <= 0) return []
  if (n === 1) return [0]
  const idx = [0, n - 1]
  if (n >= 5 && largeurUtile >= 360) idx.splice(1, 0, Math.round((n - 1) / 2))
  return idx
}

/** Largeurs relatives de barres (la plus longue vaut 1). */
export function proportions(totaux: readonly number[]): number[] {
  const max = Math.max(0, ...totaux)
  return totaux.map((t) => (max > 0 ? t / max : 0))
}
