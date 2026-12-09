/**
 * useAgendaViewNav : etat de la vue calendrier (mois/semaine/jour) + navigation
 * prev/next/today. Toutes les grilles sont custom — on pilote selectedDate.
 */
import { ref, computed } from 'vue'
import { startOfISOWeek, capitalizeFirst } from '@/utils/date'
import { isPhoneViewport } from '@/utils/viewport'

export type AgendaView = 'month' | 'week' | 'day'

function pad(n: number): string { return String(n).padStart(2, '0') }
function toIso(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

function getWeekBounds(iso: string): [Date, Date] {
  const monday = startOfISOWeek(new Date(`${iso}T00:00:00`))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return [monday, sunday]
}

const VIEW_KEY = 'cc_agenda_view'
function loadInitialView(): AgendaView {
  // Sur téléphone, sept colonnes sont illisibles : l'agenda s'ouvre sur le
  // jour (choix « Mobile A »), quel que soit le choix gardé sur ordinateur.
  if (isPhoneViewport()) return 'day'
  try {
    const v = localStorage.getItem(VIEW_KEY)
    if (v === 'month' || v === 'week' || v === 'day') return v
  } catch { /* ignore */ }
  return 'week'
}

export function useAgendaViewNav(initialDate?: string) {
  const activeView = ref<AgendaView>(loadInitialView())
  const selectedDate = ref(initialDate ?? toIso(new Date()))

  const currentTitle = computed(() => {
    const d = new Date(`${selectedDate.value}T00:00:00`)
    if (isNaN(d.getTime())) return ''
    if (activeView.value === 'month') {
      return capitalizeFirst(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))
    }
    if (activeView.value === 'day') {
      return capitalizeFirst(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))
    }
    const [start, end] = getWeekBounds(selectedDate.value)
    const sameMonth = start.getMonth() === end.getMonth()
    return sameMonth
      ? `${start.getDate()} - ${end.getDate()} ${start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
      : `${start.getDate()} ${start.toLocaleDateString('fr-FR', { month: 'short' })} - ${end.getDate()} ${end.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}`
  })

  function shiftDays(days: number) {
    const d = new Date(`${selectedDate.value}T00:00:00`)
    d.setDate(d.getDate() + days)
    selectedDate.value = toIso(d)
  }

  function shiftMonths(delta: number) {
    const d = new Date(`${selectedDate.value}T00:00:00`)
    d.setMonth(d.getMonth() + delta)
    selectedDate.value = toIso(d)
  }

  function goPrev() {
    if (activeView.value === 'month') shiftMonths(-1)
    else if (activeView.value === 'week') shiftDays(-7)
    else shiftDays(-1)
  }
  function goNext() {
    if (activeView.value === 'month') shiftMonths(1)
    else if (activeView.value === 'week') shiftDays(7)
    else shiftDays(1)
  }
  function goToday() { selectedDate.value = toIso(new Date()) }
  function switchView(view: AgendaView) {
    activeView.value = view
    // Le choix fait sur téléphone ne remplace pas celui de l'ordinateur.
    if (isPhoneViewport()) return
    try { localStorage.setItem(VIEW_KEY, view) } catch { /* ignore */ }
  }

  return { activeView, currentTitle, selectedDate, goPrev, goNext, goToday, switchView }
}
