/**
 * DashboardTeacher.vue
 * ---------------------------------------------------------------------------
 * Accueil enseignant : en-tête, onglets (À faire, Suivi, Analyse, Plus) et
 * contenu de l'onglet. La frise est dans Devoirs (« Liste | Frise »).
 */
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  Settings, Users, TrendingUp, Notebook, Library, ListChecks, ChevronDown,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import { useToast }        from '@/composables/useToast'
import { isEditableTarget } from '@/composables/useSlashFocusSearch'
import { homeScope }       from '@/composables/useTeacherHome'
import ContextMenu, { type ContextMenuItem } from '@/components/ui/ContextMenu.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import TeacherHeader     from './TeacherHeader.vue'
import TeacherAccueil    from './TeacherAccueil.vue'
import TabSuiviEtudiants from './TabSuiviEtudiants.vue'
import TabEngagement     from './TabEngagement.vue'
import TabPagevive       from './TabPagevive.vue'
import TabAnalytique     from './TabAnalytique.vue'
import TabPromotions     from './TabPromotions.vue'
import TabReglages       from './TabReglages.vue'
import type { Promotion } from '@/types'
import type { GanttRow, ANoterItem } from '@/composables/useDashboardTeacher'

export type TeacherDashTab =
  'accueil' | 'promotions' | 'frise' | 'analytique' | 'reglages' | 'suivi' | 'engagement' | 'pagevive'

const { showToast } = useToast()

// ── Props ────────────────────────────────────────────────────────────────────
const props = defineProps<{
  loadingTeacher: boolean
  greetingName: string
  today: string

  // Promos
  promos: Promotion[]
  activePromoId: number | null
  savingPromo: boolean
  deletingPromoId: number | null
  renamingPromoId: number | null
  renamingPromoValue: string

  // Données
  allStudents: { id: number; promo_id: number; name?: string }[]
  ganttAll: GanttRow[]
  aNoter: ANoterItem[]
  unreadDmEntries: { name: string; count: number }[]

  dashTab: TeacherDashTab

  // Analyse
  analyticsStats: { total: number; graded: number; notGraded: number }
  gradeDistribution: { label: string; pct: number; color: string; count: number }[]
  submissionRates: { title: string; rate: number }[]
  globalModeGrade: string | null
  onlineUsersCount: number
  submissionTrend: { days: { label: string; count: number }[]; maxCount: number }
}>()

// ── Emits ────────────────────────────────────────────────────────────────────
const emit = defineEmits<{
  'update:activePromoId': [id: number]
  'update:dashTab': [tab: TeacherDashTab]
  'update:renamingPromoId': [id: number | null]
  'update:renamingPromoValue': [val: string]
  openDmFromDashboard: [name: string]
  publishDraft: [id: number]
  confirmRenamePromo: [promo: Promotion]
  changePromoColor: [id: number, color: string]
  deletePromo: [id: number, name: string]
  openNewDevoir: []
  openEcheancier: []
  openClasse: []
  openSettings: []
  openCreatePromo: []
  openIntervenants: []
  openImportStudents: [promoId: number]
  navigateDevoirs: []
  navigateMessages: []
  'update:analyticsRange': [range: '7d' | '30d' | 'all']
  openDevoirCrossPromo: [travailId: number, promoId: number, channelId: number, channelName: string]
}>()

function setTab(tab: TeacherDashTab) {
  emit('update:dashTab', tab)
}

// ── Périmètre de l'accueil ─────────────────────────────────────────────────
// « Toutes les promos » n'existe que sur À faire ; choisir une promo la rend
// aussi active pour le reste de l'application.
function setScope(id: number | null) {
  homeScope.value = id
  if (id !== null) emit('update:activePromoId', id)
}

// ── Menu « Plus » ──────────────────────────────────────────────────────────
const PLUS_TABS: { id: TeacherDashTab; label: string; icon: Component }[] = [
  { id: 'promotions', label: 'Promotions', icon: Users },
  { id: 'pagevive',   label: 'Page vive',  icon: Library },
  { id: 'reglages',   label: 'Admin',      icon: Settings },
]
const plusTab = computed(() => PLUS_TABS.find(t => t.id === props.dashTab) ?? null)
const plusMenu = ref<{ x: number; y: number } | null>(null)
const plusItems = computed<ContextMenuItem[]>(() =>
  PLUS_TABS.map(t => ({ label: t.label, icon: t.icon, action: () => setTab(t.id) })),
)
function openPlus(e: MouseEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  plusMenu.value = { x: r.left, y: r.bottom + 4 }
}

// ── Raccourcis clavier ─────────────────────────────────────────────────────
// 1 : À faire | 2 : Suivi | 3 : Analyse | ? : aide
function onDashKeydown(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return
  if (isEditableTarget(e.target)) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const map: Record<string, TeacherDashTab | 'help'> = {
    '1': 'accueil',
    '2': 'suivi',
    '3': 'analytique',
    '?': 'help',
  }
  const next = map[e.key]
  if (!next) return
  if (next === 'help') {
    showToast('Raccourcis : 1 À faire, 2 Suivi, 3 Analyse', 'info')
    return
  }
  e.preventDefault()
  setTab(next)
}
onMounted(() => window.addEventListener('keydown', onDashKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onDashKeydown))
</script>

<template>
  <div v-if="loadingTeacher" class="db-loading">
    <SkeletonLoader variant="card" :rows="4" />
  </div>

  <template v-else>
    <TeacherHeader
      :greeting-name="greetingName"
      :today="today"
      :promos="promos"
      :scope="homeScope"
      :allow-all="dashTab === 'accueil'"
      @update:scope="setScope"
      @new-devoir="emit('openNewDevoir')"
    />

    <div class="db-tabs" role="tablist">
      <button class="db-tab" role="tab" :aria-selected="dashTab === 'accueil'" :class="{ active: dashTab === 'accueil' }" @click="setTab('accueil')">
        <ListChecks :size="13" /> À faire
      </button>
      <button
        class="db-tab" role="tab"
        :aria-selected="dashTab === 'suivi' || dashTab === 'engagement'"
        :class="{ active: dashTab === 'suivi' || dashTab === 'engagement' }"
        @click="setTab('suivi')"
      >
        <Notebook :size="13" /> Suivi
      </button>
      <button class="db-tab" role="tab" :aria-selected="dashTab === 'analytique'" :class="{ active: dashTab === 'analytique' }" @click="setTab('analytique')">
        <TrendingUp :size="13" /> Analyse
      </button>
      <button
        class="db-tab" role="tab" aria-haspopup="menu"
        :aria-selected="!!plusTab"
        :class="{ active: !!plusTab }"
        @click="openPlus"
      >
        <component :is="plusTab.icon" v-if="plusTab" :size="13" />
        {{ plusTab?.label ?? 'Plus' }} <ChevronDown :size="13" />
      </button>
    </div>

    <ContextMenu
      v-if="plusMenu"
      :x="plusMenu.x"
      :y="plusMenu.y"
      :items="plusItems"
      @close="plusMenu = null"
    />

    <!-- Suivi : étudiants ou engagement -->
    <div v-if="dashTab === 'suivi' || dashTab === 'engagement'" class="db-subtabs" role="group" aria-label="Suivi">
      <button type="button" class="db-subtab" :aria-pressed="dashTab === 'suivi'" @click="setTab('suivi')">Étudiants</button>
      <button type="button" class="db-subtab" :aria-pressed="dashTab === 'engagement'" @click="setTab('engagement')">Engagement</button>
    </div>

    <TeacherAccueil
      v-if="dashTab === 'accueil'"
      :promos="promos"
      :gantt-all="ganttAll"
      :a-noter="aNoter"
      :scope="homeScope"
      :unread-dm-entries="unreadDmEntries"
      @open-devoir="(tid, pid, cid, cname) => emit('openDevoirCrossPromo', tid, pid, cid, cname)"
      @publish-draft="id => emit('publishDraft', id)"
      @open-dm="name => emit('openDmFromDashboard', name)"
    />

    <TabSuiviEtudiants v-else-if="dashTab === 'suivi'" />

    <TabEngagement v-else-if="dashTab === 'engagement'" />

    <TabAnalytique
      v-else-if="dashTab === 'analytique'"
      :analytics-stats="analyticsStats"
      :grade-distribution="gradeDistribution"
      :submission-rates="submissionRates"
      :global-mode-grade="globalModeGrade"
      :online-users-count="onlineUsersCount"
      :submission-trend="submissionTrend"
      @update:analytics-range="range => emit('update:analyticsRange', range)"
    />

    <TabPromotions
      v-else-if="dashTab === 'promotions'"
      :promos="promos"
      :active-promo-id="activePromoId"
      :saving-promo="savingPromo"
      :deleting-promo-id="deletingPromoId"
      :renaming-promo-id="renamingPromoId"
      :renaming-promo-value="renamingPromoValue"
      :all-students="allStudents"
      :gantt-all="ganttAll"
      @update:active-promo-id="id => emit('update:activePromoId', id)"
      @update:renaming-promo-id="id => emit('update:renamingPromoId', id)"
      @update:renaming-promo-value="val => emit('update:renamingPromoValue', val)"
      @confirm-rename-promo="p => emit('confirmRenamePromo', p)"
      @change-promo-color="(id, color) => emit('changePromoColor', id, color)"
      @delete-promo="(id, name) => emit('deletePromo', id, name)"
      @open-classe="emit('openClasse')"
      @open-import-students="id => emit('openImportStudents', id)"
      @open-create-promo="emit('openCreatePromo')"
    />

    <TabPagevive v-else-if="dashTab === 'pagevive'" />

    <TabReglages
      v-else-if="dashTab === 'reglages'"
      :promos="promos"
      :all-students="allStudents"
      :gantt-all="ganttAll"
      @open-intervenants="emit('openIntervenants')"
      @open-echeancier="emit('openEcheancier')"
      @navigate-devoirs="emit('navigateDevoirs')"
      @navigate-messages="emit('navigateMessages')"
      @open-settings="emit('openSettings')"
    />
  </template>
</template>

<style scoped>
/* Header, tabs, loading skeleton: see dashboard-shared.css */
.db-subtabs {
  display: inline-flex;
  align-self: flex-start;
  padding: 2px;
  margin-top: -6px;
  border: 1px solid var(--border-input);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
}
.db-subtab {
  height: 28px;
  padding: 0 12px;
  border: none;
  border-radius: calc(var(--radius-sm) - 2px);
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.db-subtab:hover { color: var(--text-primary); }
.db-subtab[aria-pressed='true'] { background: var(--bg-active); color: var(--text-primary); }
.db-subtab:focus-visible { outline: 2px solid var(--border-input); outline-offset: 1px; }
</style>
