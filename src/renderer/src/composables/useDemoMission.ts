/**
 * useDemoMission - mission tracker du mode demo.
 *
 * Resout le "cold start problem" : un visiteur arrive sur le dashboard et
 * ne sait pas par ou commencer. La mission lui donne 5 actions concretes
 * a explorer ; chaque visite de route coche une etape ; le DemoBanner
 * affiche `X/5 decouvertes`.
 *
 * Detection automatique par route (pas de hooks explicites a poser dans
 * 20 composants) : router.afterEach observe la route active, mappe vers
 * une action, persiste dans `cc_demo_mission` localStorage.
 *
 * Etat partage via une Pinia-like ref module-level pour que toutes les
 * instances du composable (DemoBanner + autres) voient la meme valeur
 * et reagissent au meme moment (sinon Map separes par composant).
 */
import { computed, ref } from 'vue'
import type { Router } from 'vue-router'
import { useAppStore } from '@/stores/app'

const STORAGE_KEY = 'cc_demo_mission'

export interface DemoMissionAction {
  id: string
  label: string
  hint: string
  done: boolean
}

// ── Catalogue des 5 actions, dans l'ordre logique d'exploration ────────
// Chaque action a un `routeMatcher` qui declenche la completion + un
// `targetRoute` qui sert au CTA "Aller a..." du DemoBanner. Un seul
// passage suffit (idempotent : reset via resetMission() ou
// window.__demoMissionReset pour les tests).
const ACTIONS_CATALOG: ReadonlyArray<{
  id: string
  label: string
  hint: string
  routeMatcher: (path: string) => boolean
  targetRoute: string
}> = [
  {
    id: 'dashboard',
    label: 'Voir l\'accueil',
    hint: 'Ce qui vous attend : devoirs, messages et échéances.',
    routeMatcher: (p) => p === '/dashboard' || p === '/',
    targetRoute: '/dashboard',
  },
  {
    id: 'messages',
    label: 'Ouvrir la messagerie',
    hint: 'Canaux par cours, mentions et fichiers partagés.',
    routeMatcher: (p) => p.startsWith('/messages'),
    targetRoute: '/messages',
  },
  {
    id: 'devoirs',
    label: 'Voir vos devoirs',
    hint: 'Échéances, dépôts et notation par grilles A-D.',
    routeMatcher: (p) => p.startsWith('/devoirs') || p.startsWith('/travaux'),
    targetRoute: '/devoirs',
  },
  {
    id: 'booking',
    label: 'Consulter l\'agenda',
    hint: 'Cours, échéances et rendez-vous de la promo.',
    routeMatcher: (p) => p.startsWith('/agenda') || p.startsWith('/booking'),
    // /agenda est ouvert aux deux rôles ; /booking est réservé aux enseignants.
    targetRoute: '/agenda',
  },
]

/** Map id -> route cible. Source unique de verite pour le DemoBanner CTA. */
export const DEMO_MISSION_TARGET_ROUTES: Readonly<Record<string, string>> =
  Object.freeze(Object.fromEntries(ACTIONS_CATALOG.map(a => [a.id, a.targetRoute])))

// ── Etat module-level (singleton partage entre tous les composables) ──
function loadInitial(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const arr = JSON.parse(raw) as unknown
    if (Array.isArray(arr)) return new Set(arr.filter((x): x is string => typeof x === 'string'))
  } catch { /* corrompu : reset */ }
  return new Set()
}

const completedIds = ref<Set<string>>(loadInitial())

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedIds.value]))
  } catch { /* quota / privacy mode : on ignore, la mission ne persistera pas */ }
}

// Helper exposable globalement pour les tests + le panneau "reset" eventuel
;(window as Window & { __demoMissionReset?: () => void }).__demoMissionReset = () => {
  completedIds.value = new Set()
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
}

// ── Hook router : detecte l'action a chaque navigation ────────────────
let routerWired = false
export function wireDemoMissionRouter(router: Router): void {
  if (routerWired) return
  routerWired = true
  router.afterEach((to) => trackDemoPath(to.path || '/'))
}

/**
 * Coche l'étape qui correspond à `path`. Appelée à chaque navigation, et
 * aussi au montage du bandeau : la toute première navigation a lieu avant
 * que la session démo soit chargée, ce qui laissait le compteur à 0.
 */
export function trackDemoPath(path: string): void {
  // Pas en mode démo : on ne suit rien (évite de polluer cc_demo_mission
  // pour les vrais utilisateurs).
  const appStore = useAppStore()
  if (!appStore.currentUser?.demo) return
  for (const action of ACTIONS_CATALOG) {
    if (action.routeMatcher(path) && !completedIds.value.has(action.id)) {
      completedIds.value = new Set([...completedIds.value, action.id])
      persist()
    }
  }
}

// ── API publique du composable ──────────────────────────────────────────
export function useDemoMission() {
  const appStore = useAppStore()

  const isActive = computed(() => appStore.currentUser?.demo === true)

  const actions = computed<DemoMissionAction[]>(() =>
    ACTIONS_CATALOG.map(a => ({
      id: a.id,
      label: a.label,
      hint: a.hint,
      done: completedIds.value.has(a.id),
    })),
  )

  const completedCount = computed(() => actions.value.filter(a => a.done).length)
  const totalCount     = computed(() => actions.value.length)
  const allDone        = computed(() => completedCount.value === totalCount.value)
  const progress       = computed(() =>
    totalCount.value === 0 ? 0 : Math.round((completedCount.value / totalCount.value) * 100),
  )

  /** Marque une action comme effectuee. Idempotent. */
  function markAction(id: string): void {
    if (!isActive.value) return
    if (completedIds.value.has(id)) return
    if (!ACTIONS_CATALOG.find(a => a.id === id)) return
    completedIds.value = new Set([...completedIds.value, id])
    persist()
  }

  /** Reinitialise toutes les actions cochees. Utile pour "Refaire le tour"
   *  quand l'utilisateur a deja explore et veut montrer la demo a un collegue. */
  function resetMission(): void {
    completedIds.value = new Set()
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
  }

  return {
    isActive,
    actions,
    completedCount,
    totalCount,
    allDone,
    progress,
    markAction,
    resetMission,
  }
}

// Export la liste des IDs valides pour les tests / wiring externe
export const DEMO_MISSION_ACTION_IDS = ACTIONS_CATALOG.map(a => a.id)
