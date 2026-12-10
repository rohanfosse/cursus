/**
 * Branche étudiant de la vue Devoirs : accueil unifié (stat pills, prochaines
 * échéances, grille projets) quand aucun projet n'est sélectionné, groupes
 * urgence + formulaires de dépôt quand un projet est actif.
 */
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import {
  CheckCircle2, Clock, Lock, AlertTriangle, Calendar, AlertCircle,
  RefreshCw, ArrowUp, BarChart2, Award, FileText, Mic, FolderOpen,
  Search, ArrowUpDown,
} from 'lucide-vue-next'
import { useAppStore }     from '@/stores/app'
import { useTravauxStore } from '@/stores/travaux'
import { deadlineClass, deadlineLabel } from '@/utils/date'
import type { Devoir, Rubric } from '@/types'
import StudentProjetFiche    from '@/components/projet/StudentProjetFiche.vue'
import StudentStatsBar       from './StudentStatsBar.vue'
import KanbanBoard           from './KanbanBoard.vue'
import { useModules }        from '@/composables/useModules'
import { useSlashFocusSearch } from '@/composables/useSlashFocusSearch'
import StudentDevoirGroup    from './StudentDevoirGroup.vue'
import DevoirsProjectCard    from './DevoirsProjectCard.vue'
import EmptyState            from '@/components/ui/EmptyState.vue'

const props = defineProps<{
  now: number
  // composable: useDevoirsStudent
  studentGroups: {
    overdue: Devoir[]
    urgent: Devoir[]
    pending: Devoir[]
    event: Devoir[]
    submitted: Devoir[]
  }
  filteredDevoirs: Devoir[]
  submittedDevoirs: Devoir[]
  studentStats: { total: number; pending: number; urgent: number; submitted: number }
  studentProjectOverview: { key: string; label: string; total: number; submitted: number; pending: number }[]
  // accueil
  nextExams: Devoir[]
  nextLivrables: Devoir[]
  nextSoutenances: Devoir[]
  studentCategories: string[]
  studentProjectTypeCounts: (cat: string) => { type: string; count: number }[]
  studentProjectStats: (cat: string) => { submitted: number; total: number; pct: number; devoirCount: number; nextDeadline: string | null; gradedCount: number; bestGrade: string | null }
  // search & sort
  studentSearch: string
  studentSort: 'deadline' | 'title' | 'type'
  // composable: useStudentDeposit
  depositingDevoirId: number | null
  depositMode: 'file' | 'link'
  depositLink: string
  depositFile: string | null
  depositFileName: string | null
  depositing: boolean
  uploading?: boolean
  uploadProgress?: number
  rubricPreview: Rubric | null
  startDeposit: (t: Devoir) => void
  cancelDeposit: () => void
  pickFile: () => void
  onFileDrop?: (payload: { path: string; name: string }) => void
  clearDepositFile: () => void
  submitDeposit: (t: Devoir) => void
  // error / retry
  error: boolean
  retry: () => void
}>()

defineEmits<{
  (e: 'update:depositMode', v: 'file' | 'link'): void
  (e: 'update:depositLink', v: string): void
  (e: 'update:studentSearch', v: string): void
  (e: 'update:studentSort', v: 'deadline' | 'title' | 'type'): void
}>()

const appStore     = useAppStore()
const travauxStore = useTravauxStore()
const { isEnabled } = useModules()

/** Are we on the accueil (no project selected, multiple categories)? */
const isAccueil = computed(() => !appStore.activeProject && props.studentCategories.length > 0)

// ── Scroll to top button ──────────────────────────────────────────────────
const showScrollTop = ref(false)
let scrollEl: HTMLElement | null = null
function onDevoirsScroll() {
  showScrollTop.value = !!scrollEl && scrollEl.scrollTop > 200
}
function scrollToTop() {
  scrollEl?.scrollTo({ top: 0, behavior: 'smooth' })
}

// ── Raccourci clavier : '/' focalise la recherche (convention cross-vues) ──
useSlashFocusSearch('.sdv-search-input')

onMounted(() => {
  scrollEl = document.querySelector('.devoirs-scroll-area') as HTMLElement | null
  scrollEl?.addEventListener('scroll', onDevoirsScroll, { passive: true })
})
onBeforeUnmount(() => {
  scrollEl?.removeEventListener('scroll', onDevoirsScroll)
  scrollEl = null
})

/** Shared deposit props forwarded to every group */
const depositProps = computed(() => ({
  now: props.now,
  depositingDevoirId: props.depositingDevoirId,
  depositMode: props.depositMode,
  depositLink: props.depositLink,
  depositFile: props.depositFile,
  depositFileName: props.depositFileName,
  depositing: props.depositing,
  uploading: props.uploading,
  uploadProgress: props.uploadProgress,
  rubricPreview: props.rubricPreview,
  startDeposit: props.startDeposit,
  cancelDeposit: props.cancelDeposit,
  pickFile: props.pickFile,
  onFileDrop: props.onFileDrop,
  clearDepositFile: props.clearDepositFile,
  submitDeposit: props.submitDeposit,
}))

/** Cached project stats for all categories */
const cachedProjectStats = computed(() => {
  const map: Record<string, ReturnType<typeof props.studentProjectStats>> = {}
  for (const cat of props.studentCategories) map[cat] = props.studentProjectStats(cat)
  return map
})

/** Group devoirs for current student (travaux assigned to a group) */
const groupDevoirs = computed<Devoir[]>(() =>
  props.filteredDevoirs.filter(d => d.assigned_to === 'group' && d.group_id != null),
)

const kanbanExpanded = ref<Record<number, boolean>>({})

/** Global progression percentage */
const globalPct = computed(() => {
  const t = props.studentStats.total
  return t > 0 ? Math.round((props.studentStats.submitted / t) * 100) : 0
})
</script>

<template>
  <!-- Squelettes -->
  <div v-if="travauxStore.loading" class="devoirs-list">
    <div v-for="i in 4" :key="i" class="skel-card">
      <div class="skel skel-line skel-w30" style="height:12px" />
      <div class="skel skel-line skel-w70" style="height:16px;margin-top:10px" />
      <div class="skel skel-line skel-w90" style="height:12px;margin-top:8px" />
      <div class="skel skel-line skel-w50" style="height:12px;margin-top:6px" />
    </div>
  </div>

  <!-- État erreur -->
  <EmptyState
    v-else-if="error"
    size="lg"
    tone="danger"
    :icon="AlertCircle"
    title="Impossible de charger les devoirs"
    subtitle="Une erreur est survenue. Vérifiez votre connexion et réessayez."
  >
    <button class="btn-primary" @click="retry"><RefreshCw :size="13" /> Réessayer</button>
  </EmptyState>

  <!-- État vide -->
  <EmptyState
    v-else-if="filteredDevoirs.length === 0"
    size="lg"
    tone="success"
    :icon="CheckCircle2"
    title="Aucun devoir assigné"
    subtitle="Vos devoirs apparaîtront ici dès qu'un responsable en créera pour votre promotion."
  />

  <!-- ══ ACCUEIL étudiant (aucun projet sélectionné) - même layout que prof ══ -->
  <div v-else-if="isAccueil" class="dv-page">

    <!-- ── Resume : une phrase et une barre fine (plus d'anneau ni de pastilles
         colorees, qui disaient la meme chose quatre fois) ─────────────── -->
    <div class="sdv-summary">
      <p class="sdv-summary-line">
        <strong>{{ studentStats.submitted }}</strong> rendu{{ studentStats.submitted > 1 ? 's' : '' }}
        sur {{ studentStats.total }} devoir{{ studentStats.total > 1 ? 's' : '' }}
        <template v-if="studentStats.pending > 0">
          <span class="sdv-summary-sep" aria-hidden="true">·</span>
          <strong class="sdv-summary-warn">{{ studentStats.pending }}</strong> à rendre
        </template>
        <template v-if="studentStats.urgent > 0">
          <span class="sdv-summary-sep" aria-hidden="true">·</span>
          <strong class="sdv-summary-danger">{{ studentStats.urgent }}</strong> urgent{{ studentStats.urgent > 1 ? 's' : '' }}
        </template>
      </p>
      <div
        class="sdv-summary-bar"
        role="progressbar"
        :aria-valuenow="globalPct" aria-valuemin="0" aria-valuemax="100"
        :aria-label="`${globalPct} % des devoirs rendus`"
      >
        <span class="sdv-summary-bar-fill" :style="{ width: globalPct + '%' }" />
      </div>
    </div>

    <!-- ── Prochaines échéances ────────────────────────────────────── -->
    <div v-if="nextExams.length || nextLivrables.length || nextSoutenances.length" class="sdv-next-section">
      <h4 class="dv-section-title"><Clock :size="14" /> Prochaines échéances</h4>
      <p class="dv-section-desc">Les devoirs à venir regroupés par type.</p>

      <div class="dv-next-grid">
        <!-- CCTL / Étude de cas -->
        <div v-if="nextExams.length" class="dv-next-card dv-next-card--exam">
          <div class="dv-next-card-header sdv-next-header--exam">
            <Award :size="16" />
            <span>CCTL &amp; Études de cas</span>
          </div>
          <div class="sdv-next-card-list">
            <div v-for="d in nextExams" :key="d.id" class="dv-next-item" @click="appStore.activeProject = d.category ?? null">
              <span class="dv-next-item-title">{{ d.title }}</span>
              <span class="deadline-badge" :class="deadlineClass(d.deadline)">{{ deadlineLabel(d.deadline) }}</span>
            </div>
          </div>
        </div>

        <!-- Livrables -->
        <div v-if="nextLivrables.length" class="dv-next-card dv-next-card--livrable">
          <div class="dv-next-card-header sdv-next-header--livrable">
            <FileText :size="16" />
            <span>Livrables</span>
          </div>
          <div class="sdv-next-card-list">
            <div v-for="d in nextLivrables" :key="d.id" class="dv-next-item" @click="appStore.activeProject = d.category ?? null">
              <span class="dv-next-item-title">{{ d.title }}</span>
              <span class="deadline-badge" :class="deadlineClass(d.deadline)">{{ deadlineLabel(d.deadline) }}</span>
            </div>
          </div>
        </div>

        <!-- Soutenances -->
        <div v-if="nextSoutenances.length" class="dv-next-card dv-next-card--soutenance">
          <div class="dv-next-card-header sdv-next-header--soutenance">
            <Mic :size="16" />
            <span>Soutenances</span>
          </div>
          <div class="sdv-next-card-list">
            <div v-for="d in nextSoutenances" :key="d.id" class="dv-next-item" @click="appStore.activeProject = d.category ?? null">
              <span class="dv-next-item-title">{{ d.title }}</span>
              <span class="deadline-badge" :class="deadlineClass(d.deadline)">{{ deadlineLabel(d.deadline) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Projets grid ────────────────────────────────────────────── -->
    <div class="sdv-section">
      <h4 class="dv-section-title"><FolderOpen :size="14" /> Projets</h4>
      <p class="dv-section-desc">Cliquez sur un projet pour voir vos devoirs en détail.</p>

      <div class="dv-proj-grid">
        <DevoirsProjectCard
          v-for="cat in studentCategories" :key="cat"
          :name="cat"
          :type-counts="studentProjectTypeCounts(cat)"
          :submitted="cachedProjectStats[cat].submitted"
          :total="cachedProjectStats[cat].total"
          :pct="cachedProjectStats[cat].pct"
          :devoir-count="cachedProjectStats[cat].devoirCount"
          :next-deadline="cachedProjectStats[cat].nextDeadline"
          :graded-count="cachedProjectStats[cat].gradedCount"
          :best-grade="cachedProjectStats[cat].bestGrade"
          @click="appStore.activeProject = cat"
        />
      </div>
    </div>
  </div>

  <!-- ══ VUE PROJET (un projet sélectionné) - groupes urgence + dépôt ══ -->
  <template v-else>
    <!-- Stats bar (sticky) -->
    <StudentStatsBar v-if="filteredDevoirs.length > 0" :stats="studentStats" class="sticky-stats" />

    <!-- Search & sort bar -->
    <div v-if="filteredDevoirs.length > 3" class="sdv-toolbar">
      <div class="sdv-search">
        <Search :size="13" class="sdv-search-icon" />
        <input
          type="text"
          class="sdv-search-input"
          placeholder="Rechercher un devoir...  ( / )"
          :value="studentSearch"
          @input="$emit('update:studentSearch', ($event.target as HTMLInputElement).value)"
        />
      </div>
      <div class="sdv-sort">
        <ArrowUpDown :size="12" />
        <select
          class="sdv-sort-select"
          :value="studentSort"
          @change="$emit('update:studentSort', ($event.target as HTMLSelectElement).value as any)"
        >
          <option value="deadline">Par échéance</option>
          <option value="title">Par titre</option>
          <option value="type">Par type</option>
        </select>
      </div>
    </div>

    <!-- Fiche projet étudiant (filtre projet actif) -->
    <template v-if="appStore.activeProject && appStore.activePromoId">
      <StudentProjetFiche
        :project-key="appStore.activeProject"
        :promo-id="appStore.activePromoId"
      />
    </template>

    <!-- Groupes de devoirs (uniquement si PAS de projet selectionne) -->
    <div v-if="!appStore.activeProject" class="devoirs-grouped">
      <StudentDevoirGroup
        :devoirs="studentGroups.overdue"
        variant="overdue"
        header-class="group-header--muted"
        :icon="Lock"
        label="À rattraper"
        :count="studentGroups.overdue.length"
        subtitle="La date est passée — le dépôt est fermé"
        title="Date dépassée — dépôt fermé"
        v-bind="depositProps"
        @update:deposit-mode="$emit('update:depositMode', $event)"
        @update:deposit-link="$emit('update:depositLink', $event)"
      />

      <StudentDevoirGroup
        :devoirs="studentGroups.urgent"
        variant="urgent"
        header-class="group-header--warning"
        :icon="AlertTriangle"
        label="Urgent"
        :count="studentGroups.urgent.length"
        subtitle="Moins de 3 jours avant l'échéance"
        title="Moins de 3 jours avant l'échéance"
        v-bind="depositProps"
        @update:deposit-mode="$emit('update:depositMode', $event)"
        @update:deposit-link="$emit('update:depositLink', $event)"
      />

      <StudentDevoirGroup
        :devoirs="studentGroups.pending"
        variant="pending"
        header-class="group-header--accent"
        :icon="Clock"
        label="À rendre"
        :count="studentGroups.pending.length"
        subtitle="Vous avez encore du temps, mais pensez-y"
        title="Plus de 3 jours avant l'échéance"
        v-bind="depositProps"
        @update:deposit-mode="$emit('update:depositMode', $event)"
        @update:deposit-link="$emit('update:depositLink', $event)"
      />

      <StudentDevoirGroup
        :devoirs="studentGroups.event"
        variant="event"
        header-class="group-header--purple"
        :icon="Calendar"
        label="Présence requise"
        :count="studentGroups.event.length"
        v-bind="depositProps"
        @update:deposit-mode="$emit('update:depositMode', $event)"
        @update:deposit-link="$emit('update:depositLink', $event)"
      />

      <StudentDevoirGroup
        :devoirs="submittedDevoirs"
        variant="submitted"
        header-class="group-header--success"
        :icon="CheckCircle2"
        label="Rendus"
        :count="`${submittedDevoirs.length} / ${filteredDevoirs.length}`"
        title="Devoirs soumis"
        v-bind="depositProps"
        @update:deposit-mode="$emit('update:depositMode', $event)"
        @update:deposit-link="$emit('update:depositLink', $event)"
      />
    </div>
  </template>

  <!-- ═══ Kanbans de groupe ═══ -->
  <div v-if="isEnabled('kanban') && groupDevoirs.length && appStore.activeProject" class="sdv-kb-section">
    <div class="sdv-kb-header">
      <FolderOpen :size="14" />
      <span>Kanbans de groupe</span>
    </div>
    <div v-for="d in groupDevoirs" :key="d.id" class="sdv-kb-item">
      <button class="sdv-kb-item-toggle" @click="kanbanExpanded[d.id] = !kanbanExpanded[d.id]">
        <span class="sdv-kb-item-title">{{ d.title }}</span>
        <span class="sdv-kb-item-arrow">{{ kanbanExpanded[d.id] ? '▲' : '▼' }}</span>
      </button>
      <div v-if="kanbanExpanded[d.id]" class="sdv-kb-board">
        <KanbanBoard :travail-id="d.id" :group-id="d.group_id!" :read-only="false" />
      </div>
    </div>
  </div>

  <!-- Scroll to top -->
  <Transition name="scroll-btn-fade">
    <button v-if="showScrollTop" class="devoirs-scroll-top" aria-label="Remonter en haut" @click="scrollToTop">
      <ArrowUp :size="18" />
    </button>
  </Transition>
</template>

<style scoped>
.devoirs-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 780px;
  margin: 0 auto;
  padding: 0 4px;
}

.devoirs-grouped {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 780px;
  margin: 0 auto;
  padding: 0 4px;
}

/* ── Squelettes ──────────────────────────────────────────────────────────── */
.skel-card {
  background: var(--bg-sidebar);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sticky-stats { position: sticky; top: 0; z-index: 10; background: var(--bg-main); }

/* ── Toolbar (search + sort) ───────────────────────────────────────────────── */
.sdv-toolbar {
  display: flex; align-items: center; gap: 8px;
  max-width: 780px; margin: 0 auto 12px; padding: 0 4px;
}
.sdv-search {
  flex: 1; display: flex; align-items: center; gap: 6px;
  background: var(--bg-sidebar); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 6px 10px;
  transition: border-color var(--t-fast);
}
.sdv-search:focus-within { border-color: var(--accent); }
.sdv-search-icon { color: var(--text-muted); flex-shrink: 0; }
.sdv-search-input {
  flex: 1; border: none; background: transparent;
  font-size: 12px; color: var(--text-primary);
  font-family: var(--font); outline: none;
}
.sdv-search-input::placeholder { color: var(--text-muted); }
.sdv-sort {
  display: flex; align-items: center; gap: 4px;
  color: var(--text-muted); flex-shrink: 0;
}
.sdv-sort-select {
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: var(--bg-sidebar); color: var(--text-secondary);
  font-size: 11px; font-family: var(--font);
  padding: 4px 8px; cursor: pointer; outline: none;
}
.sdv-sort-select:focus { border-color: var(--accent); }

/* ── Resume etudiant ───────────────────────────────────────────────────── */
.sdv-summary {
  margin: 0 0 8px;
  display: flex; flex-direction: column; gap: 8px;
}
.sdv-summary-line { margin: 0; font-size: 14px; color: var(--text-secondary); line-height: 1.5; }
.sdv-summary-line strong { color: var(--text-primary); font-weight: 700; }
.sdv-summary-line .sdv-summary-warn { color: var(--color-warning); }
.sdv-summary-line .sdv-summary-danger { color: var(--color-danger); }
.sdv-summary-sep { margin: 0 6px; color: var(--text-muted); }
.sdv-summary-bar { height: 4px; border-radius: 2px; background: var(--bg-active); overflow: hidden; max-width: 320px; }
.sdv-summary-bar-fill { display: block; height: 100%; background: var(--color-success); border-radius: 2px; transition: width .4s ease; }

/* ── Student accueil specifics ───────────────────────────────────────────── */
.sdv-next-section { margin-bottom: 4px; }
.sdv-next-card-list { display: flex; flex-direction: column; gap: 8px; }
/* Types en gris (règle 1A) : l'icône et le libellé suffisent. */
.dv-next-card-header svg { color: var(--text-muted); }

/* ── Scroll to top button ── */
.devoirs-scroll-top {
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--bg-modal);
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(0,0,0,.35);
  z-index: 20;
  transition: background .15s, color .15s, transform .15s;
}
.devoirs-scroll-top:hover {
  background: var(--accent);
  color: #fff;
}
.scroll-btn-fade-enter-active, .scroll-btn-fade-leave-active { transition: opacity .2s, transform .2s; }
.scroll-btn-fade-enter-from, .scroll-btn-fade-leave-to { opacity: 0; transform: translateY(8px); }

/* ── Kanban de groupe ── */
.sdv-kb-section { display: flex; flex-direction: column; gap: 10px; padding: 16px 20px; border-top: 1px solid var(--border); }
.sdv-kb-header { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; color: #3b82f6; }
.sdv-kb-item { border-radius: var(--radius-sm); border: 1px solid var(--border); overflow: hidden; }
.sdv-kb-item-toggle {
  display: flex; align-items: center; gap: 10px; width: 100%;
  padding: 10px 14px; background: var(--bg-elevated);
  border: none; cursor: pointer; font-family: var(--font);
  text-align: left; transition: background .15s;
}
.sdv-kb-item-toggle:hover { background: var(--bg-hover); }
.sdv-kb-item-title { flex: 1; font-size: 13px; font-weight: 600; color: var(--text-primary); }
.sdv-kb-item-arrow { font-size: 11px; color: var(--text-muted); }
.sdv-kb-board { padding: 14px; background: var(--bg-main); }
</style>
