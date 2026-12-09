// ─── Accueil enseignant : liste « À faire », chiffres clés, dates courtes ────
//
// Fonctions pures (testées dans tests/frontend/composables/useTeacherHome.test.ts)
// et périmètre de l'accueil (`homeScope`) partagé tant que l'application est
// ouverte : null = toutes les promos.
import { ref } from 'vue'
import { needsSubmission, typeLabel } from '@/utils/devoir'
import type { GanttRow } from '@/composables/useDashboardTeacher'

const DAY = 86_400_000

/** Promo affichée sur l'accueil ; null = toutes. */
export const homeScope = ref<number | null>(null)

export type TodoKind = 'corriger' | 'publier' | 'rendus' | 'evenement'

export interface TodoItem {
  key: string
  kind: TodoKind
  row: GanttRow
  /** Verbe d'action, affiché avant le titre du devoir. */
  verb: string
  meta: string
  /** Libellé du bouton. */
  action: string
  /** Moment où la tâche devient urgente (ms), pour le tri. */
  due: number
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`
}

/** « aujourd'hui, 10 h », « demain, 23 h 59 », « ven. 10 h », « 12 déc., 10 h ». */
export function shortWhen(iso: string, now: Date = new Date()): string {
  const d = new Date(iso)
  const hm = d.getMinutes()
    ? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`
    : `${d.getHours()} h`
  const day0 = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((day0(d) - day0(now)) / DAY)
  if (days === 0) return `aujourd'hui, ${hm}`
  if (days === 1) return `demain, ${hm}`
  if (days > 1 && days < 7) {
    return `${d.toLocaleDateString('fr-FR', { weekday: 'short' })} ${hm}`
  }
  return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${hm}`
}

/**
 * Ce qui attend l'enseignant, du plus urgent au moins urgent :
 * - corriger : rendus sans note (urgent une semaine après l'échéance) ;
 * - publier : brouillon dont l'échéance tombe dans les 7 jours ;
 * - rendus : moins de la moitié des rendus à 3 jours de l'échéance ;
 * - evenement : CCTL ou soutenance dans les 7 jours.
 */
export function buildTodo(rows: GanttRow[], now: number = Date.now()): TodoItem[] {
  const items: TodoItem[] = []
  for (const r of rows) {
    const deadline = new Date(r.deadline).getTime()
    if (Number.isNaN(deadline)) continue
    const when = shortWhen(r.deadline, new Date(now))

    if (!r.published) {
      if (deadline > now && deadline <= now + 7 * DAY) {
        items.push({
          key: `publier-${r.id}`, kind: 'publier', row: r,
          verb: 'Publier', meta: `Brouillon, échéance ${when}`,
          action: 'Publier', due: deadline - 2 * DAY,
        })
      }
      continue
    }

    if (!needsSubmission(r)) {
      if (deadline > now && deadline <= now + 7 * DAY) {
        items.push({
          key: `evenement-${r.id}`, kind: 'evenement', row: r,
          verb: 'Préparer', meta: `${typeLabel(r.type)}, ${when}`,
          action: 'Ouvrir', due: deadline - DAY,
        })
      }
      continue
    }

    const ungraded = r.ungraded_count ?? 0
    if (ungraded > 0) {
      items.push({
        key: `corriger-${r.id}`, kind: 'corriger', row: r,
        verb: 'Corriger', meta: `${plural(ungraded, 'rendu')} sans note`,
        action: 'Corriger', due: deadline + 7 * DAY,
      })
    }

    const total = r.students_total ?? 0
    const depots = r.depots_count ?? 0
    if (deadline > now && deadline <= now + 3 * DAY && total > 0 && depots / total < 0.5) {
      items.push({
        key: `rendus-${r.id}`, kind: 'rendus', row: r,
        verb: 'Suivre', meta: `${depots} rendu${depots > 1 ? 's' : ''} sur ${total}, échéance ${when}`,
        action: 'Ouvrir', due: deadline,
      })
    }
  }
  return items.sort((a, b) => a.due - b.due)
}

export interface HomeKpis {
  aCorriger: number
  devoirsACorriger: number
  /** Taux de rendu des devoirs échus (null si aucun). */
  tauxRendu: number | null
  rendus: number
  attendus: number
  prochaine: GanttRow | null
}

export function homeKpis(rows: GanttRow[], now: number = Date.now()): HomeKpis {
  let aCorriger = 0, devoirsACorriger = 0, rendus = 0, attendus = 0
  let prochaine: GanttRow | null = null
  for (const r of rows) {
    if (!r.published) continue
    const deadline = new Date(r.deadline).getTime()
    if (Number.isNaN(deadline)) continue
    if (deadline > now && (!prochaine || deadline < new Date(prochaine.deadline).getTime())) {
      prochaine = r
    }
    if (!needsSubmission(r)) continue
    const ungraded = r.ungraded_count ?? 0
    aCorriger += ungraded
    if (ungraded > 0) devoirsACorriger++
    if (deadline <= now) {
      rendus   += r.depots_count ?? 0
      attendus += r.students_total ?? 0
    }
  }
  return {
    aCorriger, devoirsACorriger,
    tauxRendu: attendus > 0 ? Math.min(100, Math.round((rendus / attendus) * 100)) : null,
    rendus, attendus, prochaine,
  }
}

/** Devoirs publiés des 14 prochains jours. */
export function upcoming(rows: GanttRow[], now: number = Date.now(), days = 14): GanttRow[] {
  return rows
    .filter(r => {
      if (!r.published) return false
      const t = new Date(r.deadline).getTime()
      return t > now && t <= now + days * DAY
    })
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
}
