<script setup lang="ts">
/**
 * TeacherAccueil.vue - accueil enseignant, « À faire » d'abord.
 *
 * Trois chiffres clés, puis la liste de ce qui attend l'enseignant (une
 * action par ligne), l'agenda du jour et les messages non lus, et enfin les
 * échéances à venir et les derniers rendus. Le périmètre (une promo ou
 * toutes) vient de `scope`.
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ListChecks, PenLine, Send, Inbox, CalendarClock, MessageSquare, CalendarRange, FileInput,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiWidgetCard from '@/components/ui/UiWidgetCard.vue'
import UiWidgetHeaderLink from '@/components/ui/UiWidgetHeaderLink.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import WidgetAgendaJour from './teacher-widgets/WidgetAgendaJour.vue'
import {
  buildTodo, homeKpis, upcoming, shortWhen, type TodoItem, type TodoKind,
} from '@/composables/useTeacherHome'
import { needsSubmission, typeLabel } from '@/utils/devoir'
import { capitalizeFirst, relativeTime } from '@/utils/date'
import type { GanttRow, ANoterItem } from '@/composables/useDashboardTeacher'
import type { Promotion } from '@/types'

const props = defineProps<{
  promos: Promotion[]
  ganttAll: GanttRow[]
  aNoter: ANoterItem[]
  /** Promo affichée ; null = toutes. */
  scope: number | null
  unreadDmEntries: { name: string; count: number }[]
}>()

const emit = defineEmits<{
  openDevoir: [travailId: number, promoId: number, channelId: number, channelName: string]
  publishDraft: [id: number]
  openDm: [name: string]
}>()

const router = useRouter()

const TODO_LIMIT = 7
const KIND_ICON: Record<TodoKind, Component> = {
  corriger: PenLine,
  publier: Send,
  rendus: Inbox,
  evenement: CalendarClock,
}

const scopePromo = computed(() => props.promos.find(p => p.id === props.scope) ?? null)
const showPromo = computed(() => props.scope === null && props.promos.length > 1)

function inScope(r: { promo_id?: number; promo_name: string }): boolean {
  if (!scopePromo.value) return true
  return r.promo_id != null ? r.promo_id === scopePromo.value.id : r.promo_name === scopePromo.value.name
}

const rows = computed(() => props.ganttAll.filter(inScope))
const rowById = computed(() => new Map(props.ganttAll.map(r => [r.id, r])))

const kpis = computed(() => homeKpis(rows.value))
const todo = computed(() => buildTodo(rows.value))
const showAllTodo = ref(false)
const visibleTodo = computed(() => showAllTodo.value ? todo.value : todo.value.slice(0, TODO_LIMIT))

const aVenir = computed(() => upcoming(rows.value).slice(0, 6))

const rendusRecents = computed(() =>
  props.aNoter
    .filter(a => !scopePromo.value || a.promo_name === scopePromo.value.name)
    .slice()
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
    .slice(0, 6),
)

const totalUnread = computed(() => props.unreadDmEntries.reduce((s, e) => s + e.count, 0))

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`
}

function openRow(r: GanttRow) {
  emit('openDevoir', r.id, r.promo_id ?? 0, r.channel_id ?? 0, r.channel_name ?? '')
}

function openTravail(travailId: number) {
  const r = rowById.value.get(travailId)
  if (r) openRow(r)
}

function act(t: TodoItem) {
  if (t.kind === 'publier') emit('publishDraft', t.row.id)
  else openRow(t.row)
}
</script>

<template>
  <div class="ta">
    <!-- Chiffres clés -->
    <UiCard class="ta-kpis" padding="sm" as="section" aria-label="Chiffres clés">
      <div class="ta-kpi">
        <span class="ta-kpi-label">À corriger</span>
        <span class="ta-kpi-value" :class="{ 'ta-kpi-value--warn': kpis.aCorriger > 0 }">{{ kpis.aCorriger }}</span>
        <span class="ta-kpi-sub">
          {{ kpis.devoirsACorriger ? `Rendus sans note, ${plural(kpis.devoirsACorriger, 'devoir')}` : 'Tout est noté' }}
        </span>
      </div>
      <div class="ta-kpi">
        <span class="ta-kpi-label">Rendus reçus</span>
        <span class="ta-kpi-value">{{ kpis.tauxRendu == null ? '–' : `${kpis.tauxRendu} %` }}</span>
        <span class="ta-kpi-sub">
          {{ kpis.attendus ? `${kpis.rendus} sur ${kpis.attendus} attendus, devoirs échus` : 'Aucun devoir échu' }}
        </span>
      </div>
      <div class="ta-kpi">
        <span class="ta-kpi-label">Prochaine échéance</span>
        <span class="ta-kpi-value ta-kpi-value--text">
          {{ kpis.prochaine ? capitalizeFirst(shortWhen(kpis.prochaine.deadline)) : 'Aucune' }}
        </span>
        <span class="ta-kpi-sub" :title="kpis.prochaine?.title">{{ kpis.prochaine?.title ?? 'Rien de prévu' }}</span>
      </div>
    </UiCard>

    <div class="ta-main">
      <!-- À faire -->
      <UiWidgetCard :icon="ListChecks" label="À faire" class="ta-todo">
        <template v-if="todo.length" #header-extra>
          <span class="ta-count">{{ todo.length }}</span>
        </template>

        <EmptyState
          v-if="!todo.length"
          size="sm"
          tone="muted"
          title="Rien en attente"
          subtitle="Les corrections, les brouillons à publier et les échéances proches apparaîtront ici."
        />
        <ul v-else class="ta-list">
          <li v-for="t in visibleTodo" :key="t.key" class="ta-row">
            <component :is="KIND_ICON[t.kind]" :size="15" class="ta-row-icon" aria-hidden="true" />
            <div class="ta-row-main">
              <span class="ta-row-title">{{ t.verb }} <strong>{{ t.row.title }}</strong></span>
              <span class="ta-row-meta">
                {{ t.meta }}
                <template v-if="showPromo">
                  <span class="ta-sep">·</span>
                  <span class="ta-promo"><span class="ta-promo-dot" :style="{ background: t.row.promo_color }" />{{ t.row.promo_name }}</span>
                </template>
              </span>
            </div>
            <UiButton size="sm" variant="ghost" class="ta-row-btn" @click="act(t)">{{ t.action }}</UiButton>
          </li>
        </ul>
        <button v-if="todo.length > TODO_LIMIT" type="button" class="ta-more" @click="showAllTodo = !showAllTodo">
          {{ showAllTodo ? 'Réduire' : `Tout afficher (${todo.length})` }}
        </button>
      </UiWidgetCard>

      <div class="ta-side">
        <WidgetAgendaJour />

        <UiWidgetCard :icon="MessageSquare" label="Messages">
          <template #header-extra>
            <UiWidgetHeaderLink @click="router.push('/messages')" />
          </template>
          <p v-if="!unreadDmEntries.length" class="ta-empty">Aucun message non lu.</p>
          <ul v-else class="ta-lines">
            <li v-for="e in unreadDmEntries.slice(0, 5)" :key="e.name">
              <button type="button" class="ta-line" @click="emit('openDm', e.name)">
                <span class="ta-line-title">{{ e.name }}</span>
                <span class="ta-badge" :aria-label="`${e.count} non lu${e.count > 1 ? 's' : ''}`">{{ e.count }}</span>
              </button>
            </li>
            <li v-if="unreadDmEntries.length > 5" class="ta-lines-more">
              {{ totalUnread }} messages non lus au total
            </li>
          </ul>
        </UiWidgetCard>
      </div>
    </div>

    <div class="ta-bottom">
      <UiWidgetCard :icon="CalendarRange" label="À venir">
        <template #header-extra>
          <UiWidgetHeaderLink label="Devoirs" @click="router.push('/devoirs')" />
        </template>
        <p v-if="!aVenir.length" class="ta-empty">Aucune échéance dans les 14 prochains jours.</p>
        <ul v-else class="ta-lines">
          <li v-for="r in aVenir" :key="r.id">
            <button type="button" class="ta-line" @click="openRow(r)">
              <span class="ta-line-when">{{ capitalizeFirst(shortWhen(r.deadline)) }}</span>
              <span class="ta-line-title">{{ r.title }}</span>
              <span class="ta-line-meta">
                {{ needsSubmission(r) ? `${r.depots_count ?? 0}/${r.students_total ?? 0} rendus` : typeLabel(r.type) }}
              </span>
            </button>
          </li>
        </ul>
      </UiWidgetCard>

      <UiWidgetCard :icon="FileInput" label="Derniers rendus">
        <p v-if="!rendusRecents.length" class="ta-empty">Tous les rendus sont notés.</p>
        <ul v-else class="ta-lines">
          <li v-for="a in rendusRecents" :key="a.depot_id">
            <button type="button" class="ta-line" @click="openTravail(a.travail_id)">
              <span class="ta-line-title"><strong>{{ a.student_name }}</strong> <span class="ta-muted">{{ a.travail_title }}</span></span>
              <span class="ta-line-meta">{{ relativeTime(a.submitted_at) }}</span>
            </button>
          </li>
        </ul>
      </UiWidgetCard>
    </div>
  </div>
</template>

<style scoped>
.ta { display: flex; flex-direction: column; gap: 16px; }

/* ── Chiffres clés : une carte, trois cellules séparées ── */
.ta-kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 0 !important;
}
.ta-kpi {
  display: flex; flex-direction: column; gap: 2px;
  padding: 14px 18px;
  min-width: 0;
}
.ta-kpi + .ta-kpi { border-left: 1px solid var(--border); }
.ta-kpi-label { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
.ta-kpi-value {
  font-family: var(--font-display);
  font-size: 26px; font-weight: 700; letter-spacing: -0.02em;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.ta-kpi-value--warn { color: var(--color-warning); }
.ta-kpi-value--text { font-size: 20px; line-height: 1.5; }
.ta-kpi-sub {
  font-size: 12px; color: var(--text-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ── Grilles ── */
.ta-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
  align-items: start;
}
.ta-side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.ta-bottom {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

/* ── À faire ── */
.ta-count {
  font-size: 12px; font-weight: 600; color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.ta-list { list-style: none; margin: 0; padding: 0; }
.ta-row {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}
.ta-row:first-child { border-top: none; padding-top: 2px; }
.ta-row-icon { flex-shrink: 0; color: var(--text-muted); }
.ta-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.ta-row-title {
  font-size: 13.5px; color: var(--text-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ta-row-title strong { color: var(--text-primary); font-weight: 600; }
.ta-row-meta {
  font-size: 12px; color: var(--text-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ta-row-btn { flex-shrink: 0; }
.ta-sep { margin-right: 4px; }
.ta-promo { display: inline-flex; align-items: center; gap: 4px; }
.ta-promo-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.ta-more {
  margin-top: 6px;
  background: none; border: none; padding: 4px 0;
  font: inherit; font-size: 12.5px; font-weight: 600;
  color: var(--text-secondary); cursor: pointer;
}
.ta-more:hover { color: var(--text-primary); text-decoration: underline; }

/* ── Listes simples (messages, à venir, rendus) ── */
.ta-empty { margin: 0; font-size: 13px; color: var(--text-muted); }
.ta-lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.ta-line {
  width: 100%;
  display: flex; align-items: baseline; gap: 10px;
  padding: 7px 6px; margin: 0 -6px;
  background: none; border: none; border-radius: var(--radius-sm);
  font: inherit; text-align: left; color: var(--text-primary); cursor: pointer;
  box-sizing: content-box;
}
.ta-line:hover { background: var(--bg-hover); }
.ta-line:focus-visible { outline: 2px solid var(--border-input); outline-offset: -2px; }
.ta-line-when {
  flex-shrink: 0; width: 112px;
  font-size: 12px; color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.ta-line-title {
  flex: 1; min-width: 0;
  font-size: 13px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ta-line-title strong { font-weight: 600; }
.ta-muted { color: var(--text-muted); margin-left: 4px; }
.ta-line-meta {
  flex-shrink: 0;
  font-size: 12px; color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.ta-badge {
  flex-shrink: 0; align-self: center;
  min-width: 18px; height: 18px; padding: 0 5px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 9px;
  background: var(--tag-bg); color: var(--text-secondary);
  font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums;
}
.ta-lines-more { padding: 6px 0 0; font-size: 12px; color: var(--text-muted); }

/* ── Écrans étroits ── */
@media (max-width: 960px) {
  .ta-main, .ta-bottom { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 600px) {
  .ta-kpis { grid-template-columns: minmax(0, 1fr); }
  .ta-kpi + .ta-kpi { border-left: none; border-top: 1px solid var(--border); }
  .ta-kpi { padding: 10px 14px; flex-direction: row; flex-wrap: wrap; align-items: baseline; column-gap: 10px; }
  .ta-kpi-label { width: 100%; }
  .ta-kpi-value { font-size: 20px; }
  .ta-kpi-value--text { font-size: 16px; }
  .ta-kpi-sub { flex: 1; min-width: 0; }
  .ta-row { align-items: flex-start; }
  .ta-row-icon { margin-top: 2px; }
  .ta-row-title, .ta-row-meta { white-space: normal; }
  .ta-row-btn { min-height: 36px; }
  .ta-line-when { width: 92px; }
}
</style>
