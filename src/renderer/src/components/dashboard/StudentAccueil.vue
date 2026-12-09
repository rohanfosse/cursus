<script setup lang="ts">
/**
 * StudentAccueil.vue - accueil étudiant : « Les 7 prochains jours ».
 *
 * Une liste par jour, avec sur chaque ligne ce qui est attendu (rendre, déjà
 * rendu, examen en salle) ; les retards d'abord. Puis la dernière note et les
 * messages non lus, une ligne chacun.
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  CalendarRange, FileUp, CheckCircle2, School, AlertCircle, Award, MessageSquare, ChevronRight,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiWidgetCard from '@/components/ui/UiWidgetCard.vue'
import UiWidgetHeaderLink from '@/components/ui/UiWidgetHeaderLink.vue'
import { useUnreadCounts } from '@/composables/useUnreadCounts'
import { parseCategoryIcon } from '@/utils/categoryIcon'
import type { WeekItem, WeekKind, WeekDay } from '@/composables/useStudentHome'

const props = defineProps<{
  week: { overdue: WeekItem[]; days: WeekDay[] }
  lastGrade: { title: string; note: string } | null
}>()

const emit = defineEmits<{
  goToProject: [key: string]
  openNotes: []
}>()

const router = useRouter()
const { dmUnread, channelMentions } = useUnreadCounts()

const KIND_ICON: Record<WeekKind, Component> = {
  rendre: FileUp,
  rendu: CheckCircle2,
  salle: School,
}

const isEmpty = computed(() => !props.week.overdue.length && !props.week.days.length)

function projectLabel(category: string | null | undefined): string | null {
  if (!category?.trim()) return null
  return parseCategoryIcon(category).label
}

function open(item: WeekItem) {
  const cat = item.devoir.category?.trim()
  if (cat) emit('goToProject', cat)
  else router.push('/devoirs')
}

const messagesLine = computed(() => {
  const parts: string[] = []
  if (dmUnread.value) parts.push(`${dmUnread.value} message${dmUnread.value > 1 ? 's' : ''} privé${dmUnread.value > 1 ? 's' : ''} non lu${dmUnread.value > 1 ? 's' : ''}`)
  if (channelMentions.value) parts.push(`${channelMentions.value} mention${channelMentions.value > 1 ? 's' : ''}`)
  return parts.length ? parts.join(', ') : 'Aucun message non lu'
})
</script>

<template>
  <div class="sa">
    <UiWidgetCard :icon="CalendarRange" label="Les 7 prochains jours">
      <template #header-extra>
        <UiWidgetHeaderLink label="Tous mes devoirs" @click="router.push('/devoirs')" />
      </template>

      <p v-if="isEmpty" class="sa-empty">Rien de prévu dans les 7 prochains jours.</p>

      <!-- En retard -->
      <section v-if="week.overdue.length" class="sa-day">
        <h3 class="sa-day-label sa-day-label--late">
          <AlertCircle :size="13" aria-hidden="true" /> En retard
        </h3>
        <ul class="sa-list">
          <li v-for="it in week.overdue" :key="`late-${it.devoir.id}`" class="sa-row">
            <FileUp :size="15" class="sa-row-icon" aria-hidden="true" />
            <div class="sa-row-main">
              <span class="sa-row-title">{{ it.devoir.title }}</span>
              <span class="sa-row-meta">
                {{ it.meta }}<template v-if="projectLabel(it.devoir.category)"> · {{ projectLabel(it.devoir.category) }}</template>
              </span>
            </div>
            <UiButton size="sm" variant="ghost" class="sa-row-btn" @click="open(it)">Rendre</UiButton>
          </li>
        </ul>
      </section>

      <!-- Jour par jour -->
      <section v-for="day in week.days" :key="day.key" class="sa-day">
        <h3 class="sa-day-label">{{ day.label }}</h3>
        <ul class="sa-list">
          <li v-for="it in day.items" :key="it.devoir.id" class="sa-row">
            <component :is="KIND_ICON[it.kind]" :size="15" class="sa-row-icon" :class="{ 'sa-row-icon--done': it.kind === 'rendu' }" aria-hidden="true" />
            <div class="sa-row-main">
              <span class="sa-row-title">{{ it.devoir.title }}</span>
              <span class="sa-row-meta">
                {{ it.meta }}<template v-if="projectLabel(it.devoir.category)"> · {{ projectLabel(it.devoir.category) }}</template>
              </span>
            </div>
            <UiButton v-if="it.kind === 'rendre'" size="sm" variant="ghost" class="sa-row-btn" @click="open(it)">Rendre</UiButton>
            <span v-else-if="it.kind === 'rendu'" class="sa-row-status">Rendu</span>
            <button v-else type="button" class="sa-row-link" @click="open(it)">Voir</button>
          </li>
        </ul>
      </section>
    </UiWidgetCard>

    <div class="sa-lines">
      <UiCard padding="sm" as="section" class="sa-line-card" aria-label="Dernière note">
        <Award :size="15" class="sa-row-icon" aria-hidden="true" />
        <span class="sa-line-text">
          <template v-if="lastGrade">Dernière note : <strong>{{ lastGrade.note }}</strong> en {{ lastGrade.title }}</template>
          <template v-else>Pas encore de note.</template>
        </span>
        <button type="button" class="sa-line-link" @click="emit('openNotes')">Mes notes <ChevronRight :size="12" /></button>
      </UiCard>
      <UiCard padding="sm" as="section" class="sa-line-card" aria-label="Messages">
        <MessageSquare :size="15" class="sa-row-icon" aria-hidden="true" />
        <span class="sa-line-text">{{ messagesLine }}</span>
        <button type="button" class="sa-line-link" @click="router.push('/messages')">Messages <ChevronRight :size="12" /></button>
      </UiCard>
    </div>
  </div>
</template>

<style scoped>
.sa { display: flex; flex-direction: column; gap: 16px; max-width: 880px; }

.sa-empty { margin: 0; font-size: 13px; color: var(--text-muted); }

.sa-day + .sa-day { margin-top: 14px; }
.sa-day-label {
  display: flex; align-items: center; gap: 6px;
  margin: 0 0 2px;
  font-size: 12px; font-weight: 700; color: var(--text-secondary);
}
.sa-day-label--late { color: var(--color-danger); }

.sa-list { list-style: none; margin: 0; padding: 0; }
.sa-row {
  display: flex; align-items: center; gap: 12px;
  padding: 9px 0;
  border-top: 1px solid var(--border);
}
.sa-row:first-child { border-top: none; }
.sa-row-icon { flex-shrink: 0; color: var(--text-muted); }
.sa-row-icon--done { color: var(--color-success); }
.sa-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.sa-row-title {
  font-size: 13.5px; font-weight: 600; color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.sa-row-meta {
  font-size: 12px; color: var(--text-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.sa-row-btn { flex-shrink: 0; }
.sa-row-status { flex-shrink: 0; font-size: 12.5px; font-weight: 600; color: var(--text-muted); padding: 0 8px; }
.sa-row-link {
  flex-shrink: 0;
  background: none; border: none; padding: 4px 8px;
  font: inherit; font-size: 12.5px; font-weight: 600;
  color: var(--text-secondary); cursor: pointer;
  border-radius: var(--radius-sm);
}
.sa-row-link:hover { color: var(--text-primary); background: var(--bg-hover); }

/* ── Note et messages : une ligne chacun ── */
.sa-lines { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.sa-line-card { display: flex !important; align-items: center; gap: 10px; }
.sa-line-text {
  flex: 1; min-width: 0;
  font-size: 13px; color: var(--text-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.sa-line-text strong { color: var(--text-primary); }
.sa-line-link {
  flex-shrink: 0;
  display: inline-flex; align-items: center; gap: 2px;
  background: none; border: none; padding: 2px 0;
  font: inherit; font-size: 12.5px; font-weight: 600;
  color: var(--accent); cursor: pointer;
}
.sa-line-link:hover { text-decoration: underline; }

@media (max-width: 700px) {
  .sa-lines { grid-template-columns: minmax(0, 1fr); }
  .sa-row { align-items: flex-start; }
  .sa-row-icon { margin-top: 2px; }
  .sa-row-title, .sa-row-meta { white-space: normal; }
  .sa-row-btn { min-height: 36px; }
}
</style>
