// ─── Accueil étudiant : « Les 7 prochains jours » ────────────────────────────
//
// Fonctions pures, testées dans tests/frontend/composables/useStudentHome.test.ts.
import { needsSubmission, typeLabel } from '@/utils/devoir'
import { capitalizeFirst } from '@/utils/date'
import type { Devoir } from '@/types'

const DAY = 86_400_000

/** rendre : dépôt attendu, pas encore fait ; rendu : déjà déposé ; salle : examen ou soutenance. */
export type WeekKind = 'rendre' | 'rendu' | 'salle'

export interface WeekItem {
  devoir: Devoir
  kind: WeekKind
  /** « Livrable, 23 h 59 », « CCTL, 10 h, salle B204 ». */
  meta: string
}

export interface WeekDay {
  key: string
  label: string
  items: WeekItem[]
}

function hour(d: Date): string {
  return d.getMinutes() ? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` : `${d.getHours()} h`
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dayLabel(d: Date, now: Date): string {
  const day0 = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((day0(d) - day0(now)) / DAY)
  if (diff === 0) return "Aujourd'hui"
  if (diff === 1) return 'Demain'
  return capitalizeFirst(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))
}

function toItem(t: Devoir): WeekItem {
  const d = new Date(t.deadline)
  const room = t.room?.trim()
  const base = `${typeLabel(t.type)}, ${hour(d)}`
  if (!needsSubmission(t)) {
    return { devoir: t, kind: 'salle', meta: room ? `${base}, salle ${room}` : base }
  }
  return { devoir: t, kind: t.depot_id != null ? 'rendu' : 'rendre', meta: base }
}

/**
 * Devoirs en retard (rendu attendu, pas fait, échéance passée depuis moins de
 * 30 jours) et devoirs des 7 prochains jours, regroupés par jour.
 */
export function buildWeek(devoirs: Devoir[], now: number = Date.now()): { overdue: WeekItem[]; days: WeekDay[] } {
  const nowDate = new Date(now)
  const overdue: WeekItem[] = []
  const byDay = new Map<string, WeekDay>()

  const sorted = devoirs
    .filter(t => t.deadline && !Number.isNaN(new Date(t.deadline).getTime()))
    .slice()
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())

  for (const t of sorted) {
    const at = new Date(t.deadline).getTime()
    if (at <= now) {
      if (needsSubmission(t) && t.depot_id == null && at > now - 30 * DAY) {
        overdue.push({ ...toItem(t), meta: `${typeLabel(t.type)}, échéance ${dayLabel(new Date(at), nowDate).toLowerCase()}` })
      }
      continue
    }
    if (at > now + 7 * DAY) continue
    const d = new Date(at)
    const key = dayKey(d)
    if (!byDay.has(key)) byDay.set(key, { key, label: dayLabel(d, nowDate), items: [] })
    byDay.get(key)!.items.push(toItem(t))
  }
  return { overdue, days: [...byDay.values()] }
}

/** Phrase sous la salutation : « 2 devoirs à rendre cette semaine. » */
export function weekSummary(week: { overdue: WeekItem[]; days: WeekDay[] }): string {
  const aRendre = week.days.reduce((n, d) => n + d.items.filter(i => i.kind === 'rendre').length, 0)
  const retard = week.overdue.length
  const parts: string[] = []
  if (aRendre) parts.push(`${aRendre} devoir${aRendre > 1 ? 's' : ''} à rendre cette semaine`)
  if (retard) parts.push(`${retard} en retard`)
  return parts.length ? `${capitalizeFirst(parts.join(', '))}.` : 'Rien à rendre cette semaine.'
}
