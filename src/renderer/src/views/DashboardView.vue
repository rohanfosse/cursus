<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import DashboardTeacher, { type TeacherDashTab } from '@/components/dashboard/DashboardTeacher.vue'
import DashboardStudent from '@/components/dashboard/DashboardStudent.vue'
import ErrorBoundary    from '@/components/ui/ErrorBoundary.vue'
import { useAppStore }    from '@/stores/app'
import { useModalsStore } from '@/stores/modals'
import { useTravauxStore } from '@/stores/travaux'
import { useRouter, useRoute } from 'vue-router'
import { capitalizeFirst } from '@/utils/date'

import { useDashboardTeacher } from '@/composables/useDashboardTeacher'
import { useDashboardStudent } from '@/composables/useDashboardStudent'
import { useDashboardWidgets } from '@/composables/useDashboardWidgets'
import { useFrise }            from '@/composables/useFrise'
import { useTeacherAnalytics } from '@/composables/useTeacherAnalytics'
import { useActionCenter }     from '@/composables/useActionCenter'

const appStore     = useAppStore()
const modals       = useModalsStore()
const travauxStore = useTravauxStore()
const router       = useRouter()
const route        = useRoute()

// ── Onboarding première visite ──────────────────────────────────────────────
const ONBOARDING_KEY = 'cc_onboarding_seen'
const showOnboarding = ref(!localStorage.getItem(ONBOARDING_KEY) && appStore.isStudent)
function dismissOnboarding() {
  showOnboarding.value = false
  localStorage.setItem(ONBOARDING_KEY, '1')
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const greetingName = computed(() => (appStore.currentUser?.name ?? '').split(' ')[0])
const today = computed(() =>
  capitalizeFirst(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
)

function goToProject(key: string) {
  appStore.activeProject = key
  router.push('/devoirs')
}

// ── Tabs ────────────────────────────────────────────────────────────────────
type DashTab = 'accueil' | 'promotions' | 'frise' | 'analytique' | 'reglages' | 'suivi' | 'engagement' | 'pagevive' | 'projets' | 'notes' | 'planning'
const VALID_TABS: DashTab[] = ['accueil', 'promotions', 'frise', 'analytique', 'reglages', 'suivi', 'engagement', 'pagevive', 'projets', 'notes', 'planning']

// Migration legacy v2.252.x : l'onglet "booking" du dashboard est devenu une
// page top-level (/booking). On redirige les liens sauvegardes/bookmarks
// (`?tab=booking`) plutot que de casser l'URL.
if (route.query.tab === 'booking' && appStore.isTeacher) {
  router.replace('/booking')
}
// v2.359 : la frise enseignant est passée dans Devoirs (« Liste | Frise »).
if (route.query.tab === 'frise' && appStore.isTeacher) {
  router.replace({ path: '/devoirs', query: { vue: 'frise' } })
}

const dashTab = ref<DashTab>(
  VALID_TABS.includes(route.query.tab as DashTab) ? (route.query.tab as DashTab) : 'accueil',
)
watch(() => route.query.tab, (tab) => {
  if (tab === 'booking' && appStore.isTeacher) {
    router.replace('/booking')
    return
  }
  if (tab === 'frise' && appStore.isTeacher) {
    router.replace({ path: '/devoirs', query: { vue: 'frise' } })
    return
  }
  dashTab.value = VALID_TABS.includes(tab as DashTab) ? (tab as DashTab) : 'accueil'
})

// ── Composables ─────────────────────────────────────────────────────────────
const {
  loadingTeacher, aNoter, promos, allStudents, ganttAll,
  savingPromo, deletingPromoId,
  allReminders,
  ganttFiltered,
  renamingPromoId, renamingPromoValue,
  confirmRenamePromo, deletePromo, reloadPromos,
  loadTeacherData,
} = useDashboardTeacher()

const {
  loadingStudent,
  studentStats, recentGrades, allGradedDevoirs, recentFeedback, urgentActions, upcomingDeadlines, studentProjectCards,
  loadStudentData, cleanupTimers,
} = useDashboardStudent()

const {
  unreadDmEntries, openDmFromDashboard,
  cleanupStorage,
  publishDraft,
  checkDevoirsResources,
} = useDashboardWidgets(allStudents, ganttFiltered, allReminders, promos, reloadPromos)

const {
  friseOffset, friseDragging, ganttDateRange,
  onFriseWheel, onFriseDragStart, onFriseDragMove, onFriseDragEnd,
  setFriseZoom,
  ganttMonths, ganttTodayPct,
  frise,
  milestoneLeft, projectLineStyle, onMilestoneClick,
} = useFrise(ganttFiltered)

const analyticsRange = ref<string>('all')

const {
  gradeDistribution, submissionRates, globalModeGrade, analyticsStats,
} = useTeacherAnalytics(dashTab, ganttFiltered, analyticsRange)

const { submissionTrend } = useActionCenter(ganttFiltered)

// ── Change promo color ──────────────────────────────────────────────────────
async function changePromoColor(promoId: number, color: string) {
  const promo = promos.value.find(p => p.id === promoId)
  if (!promo) return
  try {
    await window.api.renamePromotion(promoId, promo.name, color)
    promo.color = color
  } catch { /* silently fail */ }
}

// ── Fetch rendus quand on revient sur l'accueil ─────────────────────────────
watch(dashTab, (tab) => {
  if (tab === 'accueil' && !travauxStore.allRendus.length) {
    const pid = appStore.activePromoId
    if (pid) travauxStore.fetchRendus(pid)
  }
})

// ── Lifecycle ───────────────────────────────────────────────────────────────
onMounted(async () => {
  if (appStore.isTeacher) {
    await loadTeacherData(checkDevoirsResources)
  } else {
    await loadStudentData()
  }
})

onUnmounted(() => {
  cleanupTimers()
  cleanupStorage()
})
</script>

<template>
  <ErrorBoundary label="Accueil">
  <div class="dashboard-shell">

    <!-- ════════════════════ VUE PROFESSEUR ════════════════════ -->
    <DashboardTeacher
      v-if="appStore.isTeacher"
      :loading-teacher="loadingTeacher"
      :greeting-name="greetingName"
      :today="today"
      :promos="promos"
      :active-promo-id="appStore.activePromoId"
      :saving-promo="savingPromo"
      :deleting-promo-id="deletingPromoId"
      :renaming-promo-id="renamingPromoId"
      :renaming-promo-value="renamingPromoValue"
      :all-students="allStudents"
      :gantt-all="ganttAll"
      :a-noter="aNoter"
      :unread-dm-entries="unreadDmEntries"
      :dash-tab="dashTab as TeacherDashTab"
      :analytics-stats="analyticsStats"
      :grade-distribution="gradeDistribution"
      :submission-rates="submissionRates"
      :global-mode-grade="globalModeGrade"
      :online-users-count="appStore.onlineUsers.length"
      :submission-trend="submissionTrend"
      @update:active-promo-id="appStore.activePromoId = $event"
      @update:dash-tab="(t: DashTab) => { dashTab = t; router.replace({ query: { ...route.query, tab: t === 'accueil' ? undefined : t } }) }"
      @update:renaming-promo-id="renamingPromoId = $event"
      @update:renaming-promo-value="renamingPromoValue = $event"
      @open-dm-from-dashboard="openDmFromDashboard"
      @publish-draft="publishDraft"
      @confirm-rename-promo="confirmRenamePromo"
      @change-promo-color="(id, color) => changePromoColor(id, color)"
      @delete-promo="(id, name) => deletePromo(id, name)"
      @open-new-devoir="modals.newDevoir = true"
      @open-echeancier="modals.echeancier = true"
      @open-classe="modals.classe = true"
      @open-settings="modals.settings = true"
      @open-create-promo="modals.createPromo = true"
      @open-intervenants="modals.intervenants = true"
      @open-import-students="(pid) => { appStore.activePromoId = pid; modals.importStudents = true }"
      @open-devoir-cross-promo="(tid, pid) => { if (pid) appStore.activePromoId = pid; appStore.currentTravailId = tid; modals.gestionDevoir = true }"
      @navigate-devoirs="router.push('/devoirs')"
      @navigate-messages="router.push('/messages')"
      @update:analytics-range="analyticsRange = $event"
    />

    <!-- ════════════════════ VUE ÉTUDIANT ════════════════════ -->
    <DashboardStudent
      v-else
      :greeting-name="greetingName"
      :today="today"
      :loading-student="loadingStudent"
      :show-onboarding="showOnboarding"
      :student-stats="studentStats"
      :urgent-actions="urgentActions"
      :upcoming-deadlines="upcomingDeadlines"
      :recent-grades="recentGrades"
      :all-graded-devoirs="allGradedDevoirs"
      :recent-feedback="recentFeedback"
      :student-project-cards="studentProjectCards"
      :dash-tab="dashTab"
      :frise-offset="friseOffset"
      :frise-dragging="friseDragging"
      :gantt-date-range="ganttDateRange"
      :frise="frise"
      :gantt-months="ganttMonths"
      :gantt-today-pct="ganttTodayPct"
      :milestone-left="milestoneLeft"
      :project-line-style="projectLineStyle"
      @update:dash-tab="(t: DashTab) => { dashTab = t; router.replace({ query: { ...route.query, tab: t === 'accueil' ? undefined : t } }) }"
      @update:frise-offset="friseOffset = $event"
      @dismiss-onboarding="dismissOnboarding"
      @go-to-project="goToProject"
      @on-frise-wheel="onFriseWheel"
      @on-frise-drag-start="onFriseDragStart"
      @on-frise-drag-move="onFriseDragMove"
      @on-frise-drag-end="onFriseDragEnd"
      @on-milestone-click="onMilestoneClick"
      @set-frise-zoom="setFriseZoom"
      @open-student-timeline="modals.studentTimeline = true"
      @navigate-devoirs="router.push('/devoirs')"
    />

  </div>
  </ErrorBoundary>
</template>

<style scoped>
/* ── Shell ── */
.dashboard-shell {
  flex: 1;
  overflow-y: auto;
  padding: 28px 32px 40px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 0;
}
</style>
