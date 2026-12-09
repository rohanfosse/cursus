<script setup lang="ts">
/**
 * DevoirsFrise.vue - vue « Frise » de la page Devoirs (enseignant).
 *
 * La frise quitte l'accueil (choix « Accueil enseignant A ») : elle montre
 * les devoirs de la promo active, déjà chargés par la page Devoirs.
 */
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { useTravauxStore } from '@/stores/travaux'
import { useFrise } from '@/composables/useFrise'
import TabFrise from '@/components/dashboard/TabFrise.vue'
import type { GanttRow } from '@/composables/useDashboardTeacher'

const appStore = useAppStore()
const travauxStore = useTravauxStore()

const rows = computed(() => travauxStore.ganttData as unknown as GanttRow[])

const {
  friseOffset, friseDragging, ganttDateRange,
  onFriseWheel, onFriseDragStart, onFriseDragMove, onFriseDragEnd,
  setFriseZoom,
  ganttMonths, ganttTodayPct,
  frise,
  milestoneLeft, projectLineStyle, onMilestoneClick,
} = useFrise(rows)

function goToProject(key: string) {
  appStore.activeProject = key
}
</script>

<template>
  <TabFrise
    :frise-offset="friseOffset"
    :frise-dragging="friseDragging"
    :gantt-date-range="ganttDateRange"
    :frise="frise"
    :gantt-months="ganttMonths"
    :gantt-today-pct="ganttTodayPct"
    :milestone-left="milestoneLeft"
    :project-line-style="projectLineStyle"
    @update:frise-offset="val => friseOffset = val"
    @go-to-project="goToProject"
    @on-frise-wheel="onFriseWheel"
    @on-frise-drag-start="onFriseDragStart"
    @on-frise-drag-move="onFriseDragMove"
    @on-frise-drag-end="onFriseDragEnd"
    @on-milestone-click="onMilestoneClick"
    @set-frise-zoom="setFriseZoom"
  />
</template>
