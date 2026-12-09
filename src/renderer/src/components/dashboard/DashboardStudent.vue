/**
 * DashboardStudent.vue
 * Accueil étudiant : en-tête, onglets (Accueil, Mes projets, Mes notes,
 * Planning). L'onglet Accueil montre « Les 7 prochains jours » (StudentAccueil).
 */
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { FolderOpen, Award, CalendarDays, Home } from 'lucide-vue-next'
import MobileMenuButton from '@/components/layout/MobileMenuButton.vue'
import type { StudentProjectCard } from '@/composables/useDashboardStudent'
import { weekSummary, type WeekItem, type WeekDay } from '@/composables/useStudentHome'
import type { FriseMilestone, FrisePromo } from '@/composables/useFrise'
import type { GradedDevoir } from './StudentGradesTab.vue'

import StudentAccueil from './StudentAccueil.vue'
import StudentProjectsTab from './StudentProjectsTab.vue'
import StudentGradesTab from './StudentGradesTab.vue'
import TabFrise from './TabFrise.vue'
import { useModules } from '@/composables/useModules'
import { useToast } from '@/composables/useToast'
import { isEditableTarget } from '@/composables/useSlashFocusSearch'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'

const { isEnabled } = useModules()
const { showToast } = useToast()

// ── Props ────────────────────────────────────────────────────────────────────
const props = defineProps<{
  greetingName: string
  today: string
  loadingStudent: boolean

  // Stats (mention la plus fréquente, onglet Mes notes)
  studentStats: { pending: number; submitted: number; graded: number; modeGrade: string | null }

  // Accueil : les 7 prochains jours, dernière note
  week: { overdue: WeekItem[]; days: WeekDay[] }
  lastGrade: { title: string; note: string } | null

  // All graded devoirs (for Mes notes tab)
  allGradedDevoirs: GradedDevoir[]

  // Projects
  studentProjectCards: StudentProjectCard[]

  // Tabs
  dashTab: string

  // Frise
  friseOffset: number
  friseDragging: boolean
  ganttDateRange: { start: Date; end: Date } | null
  frise: FrisePromo[]
  ganttMonths: { left: number; label: string }[]
  ganttTodayPct: number

  // Frise helpers (functions)
  milestoneLeft: (deadline: string) => string
  projectLineStyle: (milestones: FriseMilestone[]) => Record<string, string>
}>()

const summary = computed(() => weekSummary(props.week))

// ── Emits ────────────────────────────────────────────────────────────────────
const emit = defineEmits<{
  'update:dashTab': [tab: 'accueil' | 'projets' | 'notes' | 'planning']
  'update:friseOffset': [val: number]
  goToProject: [key: string]
  onFriseWheel: [e: WheelEvent]
  onFriseDragStart: [e: MouseEvent]
  onFriseDragMove: [e: MouseEvent]
  onFriseDragEnd: [e: MouseEvent]
  onMilestoneClick: [ms: FriseMilestone]
  setFriseZoom: [days: number]
  openStudentTimeline: []
  navigateDevoirs: []
}>()

// ── Raccourcis clavier dashboard etudiant ──────────────────────────────────
// 1: accueil | 2: projets | 3: notes | 4: planning (si frise) | ?: aide
type StudentDashTab = 'accueil' | 'projets' | 'notes' | 'planning'
function onDashKeydown(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return
  if (isEditableTarget(e.target)) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const map: Record<string, StudentDashTab | 'help'> = {
    '1': 'accueil',
    '2': 'projets',
    '3': 'notes',
    '4': 'planning',
    '?': 'help',
  }
  const next = map[e.key]
  if (!next) return
  if (next === 'help') {
    showToast('Raccourcis : 1 Accueil, 2 Projets, 3 Notes, 4 Planning', 'info')
    return
  }
  if (next === 'planning' && !isEnabled('frise')) return
  e.preventDefault()
  emit('update:dashTab', next)
}
onMounted(() => window.addEventListener('keydown', onDashKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onDashKeydown))
</script>

<template>
  <!-- Loading skeleton -->
  <div v-if="loadingStudent" class="db-loading">
    <SkeletonLoader variant="card" :rows="4" />
  </div>

  <template v-else>
    <!-- Header (meme design que pilote) -->
    <div class="db-header">
      <div class="db-header-left">
        <MobileMenuButton />
        <div>
          <h1 class="db-title">Bonjour, {{ greetingName }}</h1>
          <p class="db-date">{{ today }}<template v-if="dashTab === 'accueil'"> · {{ summary }}</template></p>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="db-tabs" role="tablist" aria-label="Navigation du tableau de bord">
      <button class="db-tab" role="tab" :aria-selected="dashTab === 'accueil'" :class="{ active: dashTab === 'accueil' }" @click="emit('update:dashTab', 'accueil')">
        <Home :size="13" /> Accueil
      </button>
      <button class="db-tab" role="tab" :aria-selected="dashTab === 'projets'" :class="{ active: dashTab === 'projets' }" @click="emit('update:dashTab', 'projets')">
        <FolderOpen :size="13" /> Mes projets
      </button>
      <button class="db-tab" role="tab" :aria-selected="dashTab === 'notes'" :class="{ active: dashTab === 'notes' }" @click="emit('update:dashTab', 'notes')">
        <Award :size="13" /> Mes notes
      </button>
      <button v-if="isEnabled('frise')" class="db-tab" role="tab" :aria-selected="dashTab === 'planning'" :class="{ active: dashTab === 'planning' }" @click="emit('update:dashTab', 'planning')">
        <CalendarDays :size="13" /> Planning
      </button>
    </div>

    <!-- Tab: Accueil -->
    <StudentAccueil
      v-if="dashTab === 'accueil'"
      :week="week"
      :last-grade="lastGrade"
      @go-to-project="(k) => emit('goToProject', k)"
      @open-notes="emit('update:dashTab', 'notes')"
    />

    <!-- Tab: Mes projets -->
    <StudentProjectsTab
      v-else-if="dashTab === 'projets'"
      :student-project-cards="studentProjectCards"
      @go-to-project="(k) => emit('goToProject', k)"
      @navigate-devoirs="emit('navigateDevoirs')"
    />

    <!-- Tab: Mes notes -->
    <StudentGradesTab
      v-else-if="dashTab === 'notes'"
      :graded-devoirs="allGradedDevoirs"
      :mode-grade="studentStats.modeGrade"
    />

    <!-- Tab: Planning (TabFrise) -->
    <TabFrise
      v-else-if="dashTab === 'planning'"
      :frise-offset="friseOffset"
      :frise-dragging="friseDragging"
      :gantt-date-range="ganttDateRange"
      :frise="frise"
      :gantt-months="ganttMonths"
      :gantt-today-pct="ganttTodayPct"
      :milestone-left="milestoneLeft"
      :project-line-style="projectLineStyle"
      @go-to-project="(k) => emit('goToProject', k)"
      @on-frise-wheel="(e) => emit('onFriseWheel', e)"
      @on-frise-drag-start="(e) => emit('onFriseDragStart', e)"
      @on-frise-drag-move="(e) => emit('onFriseDragMove', e)"
      @on-frise-drag-end="(e) => emit('onFriseDragEnd', e)"
      @on-milestone-click="(ms) => emit('onMilestoneClick', ms)"
      @set-frise-zoom="(days) => emit('setFriseZoom', days)"
      @update:frise-offset="(val) => emit('update:friseOffset', val)"
    />

  </template>
</template>

<style scoped>
/* Header, tabs, loading skeleton: see dashboard-shared.css */

</style>
