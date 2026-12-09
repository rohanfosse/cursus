/** StudentProjetHeader.vue - Breadcrumb, back button, and project identity */
<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, Layers, CalendarDays, Users } from 'lucide-vue-next'
import { parseCategoryIcon } from '@/utils/categoryIcon'
import type { ProjectMeta } from '@/components/modals/NewProjectModal.vue'

const props = defineProps<{
  projectKey: string
  projectMeta: ProjectMeta | null
  groupName: string | null
}>()

const emit = defineEmits<{ back: [] }>()

const parsed = computed(() => parseCategoryIcon(props.projectKey))

function formatDateRange(start?: string, end?: string): string {
  if (!start && !end) return ''
  const fmt = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  if (start && end) return `${fmt(start)} → ${fmt(end)}`
  if (end) return `Jusqu'au ${fmt(end)}`
  return `Depuis ${fmt(start!)}`
}
</script>

<template>
  <nav class="spf-breadcrumb">
    <button class="spf-back-btn" @click="emit('back')">
      <ChevronLeft :size="14" />
    </button>
    <span class="spf-bread-link" @click="emit('back')">Devoirs</span>
    <span class="spf-bread-sep">/</span>
    <span class="spf-bread-current">{{ parsed.label }}</span>
  </nav>

  <div class="spf-header-identity">
    <div class="spf-icon-wrap">
      <component :is="parsed.icon!" v-if="parsed.icon" :size="22" class="spf-project-icon" />
      <Layers v-else :size="22" class="spf-project-icon" />
    </div>
    <div class="spf-header-text">
      <h2 class="spf-project-name">{{ parsed.label }}</h2>
      <p v-if="projectMeta?.description" class="spf-project-desc">{{ projectMeta.description }}</p>
      <div class="spf-project-meta-row">
        <span v-if="projectMeta?.startDate || projectMeta?.endDate" class="spf-project-dates">
          <CalendarDays :size="11" />
          {{ formatDateRange(projectMeta?.startDate, projectMeta?.endDate) }}
        </span>
        <span v-if="groupName" class="spf-group-pill">
          <Users :size="11" /> {{ groupName }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Repris de StudentProjetFiche.vue, dont le bloc <style> global servait aussi ici. */
/* Breadcrumb */
.spf-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}
.spf-bread-link {
  cursor: pointer;
  color: var(--accent);
  transition: color var(--t-fast);
}
.spf-bread-link:hover { color: var(--accent-hover); text-decoration: underline; }
.spf-bread-sep { color: var(--text-muted); opacity: .5; }
.spf-bread-current { color: var(--text-primary); font-weight: 600; }

.spf-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 12px;
  font-family: var(--font);
  cursor: pointer;
  padding: 2px 6px 2px 2px;
  border-radius: var(--radius-xs);
  transition: color var(--t-fast), background var(--t-fast);
}
.spf-back-btn:hover { color: var(--text-primary); background: var(--bg-hover); }

.spf-header-identity {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.spf-icon-wrap {
  width: 42px;
  height: 42px;
  border-radius: var(--radius);
  background: rgba(var(--color-cctl-rgb),.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.spf-project-icon { color: var(--color-cctl); }

.spf-header-text { display: flex; flex-direction: column; gap: 3px; flex: 1; }
.spf-project-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  line-height: 1.2;
}
.spf-project-desc {
  font-size: 12.5px;
  color: var(--text-secondary);
  margin: 0;
}
.spf-project-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.spf-project-dates {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-muted);
}
.spf-group-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--radius);
  background: rgba(var(--color-cctl-rgb),.12);
  color: var(--color-cctl);
}
</style>
