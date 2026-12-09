/**
 * TeacherHeader.vue
 * ---------------------------------------------------------------------------
 * En-tête de l'accueil enseignant : salutation et date à gauche ; à droite,
 * le choix de la promo et « Nouveau devoir ».
 *
 * Sur l'onglet À faire (`allowAll`), le sélecteur propose aussi « Toutes les
 * promos » et pilote `scope` ; ailleurs, il change la promo active.
 */
<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import MobileMenuButton from '@/components/layout/MobileMenuButton.vue'
import PromoSelect from '@/components/ui/PromoSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import type { Promotion } from '@/types'

withDefaults(defineProps<{
  greetingName: string
  today: string
  promos: Promotion[]
  /** Périmètre de l'accueil (null = toutes les promos), avec `allowAll`. */
  scope?: number | null
  allowAll?: boolean
}>(), { scope: null, allowAll: false })

const emit = defineEmits<{
  'update:scope': [id: number | null]
  newDevoir: []
}>()
</script>

<template>
  <div class="db-header">
    <div class="db-header-left">
      <MobileMenuButton />
      <div>
        <h1 class="db-title">Bonjour, {{ greetingName }}</h1>
        <p class="db-date">{{ today }}</p>
      </div>
    </div>
    <div class="th-actions">
      <PromoSelect
        v-if="allowAll && promos.length > 1"
        :promos="promos"
        :model-value="scope"
        allow-all
        @update:model-value="id => emit('update:scope', id)"
      />
      <PromoSelect v-else :promos="promos" />
      <UiButton size="sm" variant="cta" class="th-new" aria-label="Nouveau devoir" @click="emit('newDevoir')">
        <Plus :size="14" aria-hidden="true" />
        <span class="th-new-label">Nouveau devoir</span>
      </UiButton>
    </div>
  </div>
</template>

<style scoped>
/* Header base (.db-header, .db-header-left, .db-title, .db-date): see dashboard-shared.css */
.th-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; min-width: 0; }
.th-new { height: 32px; }

/* Mobile : la salutation sur une ligne, le sélecteur et « + » dessous. */
@media (max-width: 600px) {
  .db-header { flex-wrap: wrap; gap: 10px; }
  .th-actions { width: 100%; }
  .th-actions :deep(.promo-select) { flex: 1; max-width: none; }
  .th-new-label { display: none; }
  .th-new { width: 36px; height: 36px; padding: 0; }
}
</style>
