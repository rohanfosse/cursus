/** StudentProjetStats.vue - Stats chips, progress bar, and deadline banner */
<script setup lang="ts">
import { Clock, CheckCircle2, Award, FolderOpen, Hash } from 'lucide-vue-next'

defineProps<{
  stats: {
    total: number; submitted: number; pending: number; overdue: number
    graded: number; avg: number | null; pct: number; docs: number; channels: number
  }
  nextDeadlineSoon: { title: string; deadline: string; label: string } | null
}>()
</script>

<template>
  <!-- Chips stats -->
  <div class="spf-stats-row">
    <span class="spf-stat-chip" :class="stats.pending > 0 ? 'spf-chip-orange' : 'spf-chip-green'">
      <CheckCircle2 :size="11" />
      {{ stats.submitted }}/{{ stats.total }} rendus
      <span v-if="stats.total" class="spf-chip-pct">({{ stats.pct }}%)</span>
    </span>
    <span v-if="stats.overdue" class="spf-stat-chip spf-chip-muted" :title="'Devoirs dont la date est passée sans dépôt'">
      <Clock :size="11" /> {{ stats.overdue }} à rattraper
    </span>
    <span v-if="stats.avg != null" class="spf-stat-chip spf-chip-blue">
      <Award :size="11" /> Moy. {{ stats.avg }}/20
    </span>
    <span v-if="stats.docs" class="spf-stat-chip spf-chip-muted">
      <FolderOpen :size="11" /> {{ stats.docs }} docs
    </span>
    <span v-if="stats.channels" class="spf-stat-chip spf-chip-muted">
      <Hash :size="11" /> {{ stats.channels }} canal{{ stats.channels > 1 ? 'ux' : '' }}
    </span>
  </div>

  <!-- Barre de progression globale -->
  <div v-if="stats.total > 0" class="spf-global-progress">
    <div class="spf-global-bar">
      <div
        class="spf-global-fill"
        :class="stats.pct === 100 ? 'fill-complete' : stats.pct > 50 ? 'fill-good' : ''"
        :style="{ width: stats.pct + '%' }"
      />
    </div>
  </div>

  <!-- Prochaine échéance banner -->
  <div v-if="nextDeadlineSoon" class="spf-deadline-banner">
    <Clock :size="14" />
    <span><strong>Prochaine échéance :</strong> {{ nextDeadlineSoon.title }} &mdash; {{ nextDeadlineSoon.label }}</span>
  </div>
</template>

<style scoped>
/* Repris de StudentProjetFiche.vue, dont le bloc <style> global servait aussi ici. */
/* Stats chips */
.spf-stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.spf-stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 20px;
  border: 1px solid transparent;
}
.spf-chip-green  { background: rgba(var(--color-success-rgb),.12);   color: var(--color-success); border-color: rgba(var(--color-success-rgb),.25); }
.spf-chip-orange { background: rgba(var(--color-warning-rgb),.12);  color: var(--color-warning); border-color: rgba(var(--color-warning-rgb),.25); }
.spf-chip-red    { background: rgba(var(--color-danger-rgb),.12);   color: var(--color-danger);  border-color: rgba(var(--color-danger-rgb),.25); }
.spf-chip-blue   { background: rgba(var(--accent-rgb),.12);  color: var(--accent);        border-color: rgba(var(--accent-rgb),.25); }
.spf-chip-muted  { background: var(--bg-elevated); color: var(--text-muted);    border-color: var(--border); }
.spf-chip-pct    { font-size: 10px; opacity: .7; }

/* Barre de progression globale */
.spf-global-progress { padding: 0; }
.spf-global-bar {
  height: 5px;
  border-radius: 3px;
  background: var(--bg-hover);
  overflow: hidden;
}
.spf-global-fill {
  height: 100%;
  border-radius: 3px;
  background: var(--accent);
  transition: width var(--motion-slow) var(--ease-out);
  opacity: .8;
}
.spf-global-fill.fill-good     { opacity: 1; }
.spf-global-fill.fill-complete { background: var(--color-success); opacity: 1; }

/* Deadline banner */
.spf-deadline-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: rgba(var(--color-warning-rgb),.1);
  border: 1px solid rgba(var(--color-warning-rgb),.25);
  color: var(--color-warning);
  font-size: 12px;
  font-weight: 500;
}
</style>
