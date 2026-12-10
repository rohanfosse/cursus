<script setup lang="ts">
/**
 * PromoSelect - sélecteur de promotion compact pour l'en-tête des pages.
 *
 * Remplace la liste des promotions de la barre latérale sur les pages qui
 * n'en ont plus (Accueil, Devoirs). Liste native : clavier, lecteurs d'écran
 * et mobile fonctionnent sans code en plus.
 *
 * `allowAll` ajoute l'option « Toutes les promos » (valeur null).
 */
import { computed, onMounted } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import type { Promotion } from '@/types'

const props = withDefaults(defineProps<{
  /** Liste fournie par le parent ; sinon chargée une fois et partagée. */
  promos?: Promotion[] | null
  /** Promo sélectionnée ; par défaut, la promo active de l'application. */
  modelValue?: number | null
  allowAll?: boolean
}>(), { promos: null, modelValue: undefined, allowAll: false })

const emit = defineEmits<{ 'update:modelValue': [id: number | null] }>()

const appStore = useAppStore()

const list = computed<Promotion[]>(() => props.promos ?? sharedPromos.value)
const value = computed<number | null>(() =>
  props.modelValue !== undefined ? props.modelValue : appStore.activePromoId,
)
const activeColor = computed(() => list.value.find(p => p.id === value.value)?.color ?? 'var(--text-muted)')

function onChange(e: Event) {
  const raw = (e.target as HTMLSelectElement).value
  const id = raw === '' ? null : Number(raw)
  if (props.modelValue === undefined && id !== null) appStore.activePromoId = id
  emit('update:modelValue', id)
}

onMounted(() => { if (!props.promos) void loadSharedPromos() })
</script>

<script lang="ts">
import { ref as sharedRef } from 'vue'
import type { Promotion as P } from '@/types'

const sharedPromos = sharedRef<P[]>([])
let loading: Promise<void> | null = null

async function loadSharedPromos(): Promise<void> {
  if (sharedPromos.value.length || loading) return loading ?? undefined
  loading = (async () => {
    try {
      const res = await window.api.getPromotions()
      if (res?.ok && Array.isArray(res.data)) sharedPromos.value = res.data
    } catch { /* hors ligne : le sélecteur reste vide */ }
    finally { loading = null }
  })()
  return loading
}
</script>

<template>
  <label v-if="list.length > 1 || allowAll" class="promo-select">
    <span class="promo-select-dot" :style="{ background: value === null ? 'var(--text-muted)' : activeColor }" aria-hidden="true" />
    <span class="sr-only">Promotion</span>
    <select :value="value ?? ''" class="promo-select-native" @change="onChange">
      <option v-if="allowAll" value="">Toutes les promos</option>
      <option v-for="p in list" :key="p.id" :value="p.id">{{ p.name }}</option>
    </select>
    <ChevronDown :size="14" class="promo-select-caret" aria-hidden="true" />
  </label>
</template>

<style scoped>
.promo-select {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 32px;
  max-width: 260px;
  border: 1px solid var(--border-input);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
  color: var(--text-primary);
  transition: border-color var(--motion-fast) var(--ease-out);
}
.promo-select:hover { border-color: var(--border-hover); }
.promo-select:focus-within { box-shadow: var(--focus-ring); }
.promo-select-dot {
  position: absolute;
  left: 11px;
  width: 8px; height: 8px;
  border-radius: 50%;
  pointer-events: none;
}
.promo-select-native {
  appearance: none;
  height: 100%;
  min-width: 0;
  padding: 0 30px 0 26px;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  cursor: pointer;
}
.promo-select-native:focus { outline: none; }
.promo-select-caret {
  position: absolute;
  right: 9px;
  color: var(--text-muted);
  pointer-events: none;
}
/* Téléphone : cible tactile de 44 px. */
@media (max-width: 768px) {
  .promo-select { height: 44px; }
}
</style>
