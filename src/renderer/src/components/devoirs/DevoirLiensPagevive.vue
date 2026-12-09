<script setup lang="ts">
/**
 * Chapitres et exercices Page vive rattaches a un devoir (etape C7) : des
 * liens, lus sur Page vive, hors de Cursus.
 */
import { ExternalLink, Library } from 'lucide-vue-next'
import { useOpenExternal } from '@/composables/useOpenExternal'

defineProps<{ liens: { nom: string; url: string }[] }>()

const { openExternal } = useOpenExternal()
</script>

<template>
  <div class="dlp">
    <span class="dlp-titre"><Library :size="12" aria-hidden="true" /> Sur Page vive</span>
    <a
      v-for="(l, i) in liens" :key="`${i}-${l.url}`"
      :href="l.url" class="dlp-lien"
      target="_blank" rel="noopener noreferrer"
      @click.prevent="openExternal(l.url)"
    ><span class="dlp-nom">{{ l.nom }}</span><ExternalLink :size="10" aria-hidden="true" /></a>
  </div>
</template>

<style scoped>
.dlp {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
}
.dlp-titre {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 600; color: var(--text-secondary);
}
.dlp-lien {
  display: inline-flex; align-items: center; gap: 4px;
  max-width: 100%;
  font-size: 11.5px; font-weight: 500;
  padding: 2px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-primary);
  text-decoration: none;
  transition: border-color var(--t-fast), background var(--t-fast);
}
.dlp-nom { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dlp-lien:hover { border-color: var(--accent); background: var(--accent-subtle); }
.dlp-lien:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
</style>
