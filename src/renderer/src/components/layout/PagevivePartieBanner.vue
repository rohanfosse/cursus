<!--
  PagevivePartieBanner : « Quiz en cours », pour l'etudiant dont la promo joue
  une partie lancee dans Page vive (etape C5 du pont). Jouer ouvre la partie
  dans le panneau Page vive, pseudo prerempli ; Plus tard ferme la banniere
  pour cette partie (le panneau la propose encore).
-->
<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Zap } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { usePagevivePartie } from '@/composables/usePagevivePartie'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()
const pv = usePagevivePartie()

const actif = computed(() => appStore.isStudent && !appStore.currentUser?.demo)
watch(actif, (on) => (on ? pv.demarrer() : pv.arreter()), { immediate: true })
onUnmounted(() => pv.arreter())

// Dans le panneau Page vive, la partie est proposee en haut de l'espace.
const visible = computed(() => actif.value && pv.aAnnoncer.value && route.name !== 'pagevive')

function jouer() {
  const code = pv.partie.value?.code
  if (!code) return
  pv.ignorer()
  void router.push({ name: 'pagevive', query: { partie: code } })
}
</script>

<template>
  <Transition name="pv-partie-slide">
    <div v-if="visible && pv.partie.value" class="pv-partie" role="status" aria-live="polite">
      <div class="pv-partie-head">
        <span class="pv-partie-dot" aria-hidden="true" />
        <Zap :size="14" class="pv-partie-icon" aria-hidden="true" />
        Quiz en cours dans Page vive
      </div>
      <div class="pv-partie-titre">{{ pv.partie.value.titre }}</div>
      <div class="pv-partie-actions">
        <button class="pv-partie-btn pv-partie-btn--jouer" @click="jouer">Jouer</button>
        <button class="pv-partie-btn" @click="pv.ignorer()">Plus tard</button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.pv-partie {
  position: fixed;
  top: calc(var(--titlebar-height, 32px) + var(--space-md));
  right: var(--space-lg);
  z-index: var(--z-modal-bg);
  width: 320px;
  max-width: calc(100vw - 32px);
  padding: var(--space-lg);
  background: var(--bg-modal);
  border: 1px solid rgba(var(--accent-rgb), .45);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
.pv-partie-head {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
}
.pv-partie-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--color-danger);
  animation: pv-partie-pulse 2s infinite;
}
.pv-partie-icon { color: var(--accent); flex-shrink: 0; }
.pv-partie-titre {
  margin: var(--space-sm) 0 var(--space-md);
  font-size: var(--text-md);
  font-weight: 700;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.pv-partie-actions { display: flex; gap: var(--space-sm); }
.pv-partie-btn {
  flex: 1;
  padding: 8px 14px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background var(--t-base), color var(--t-base), filter var(--t-base);
}
.pv-partie-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.pv-partie-btn--jouer { background: var(--accent); border-color: var(--accent); color: #fff; }
.pv-partie-btn--jouer:hover { background: var(--accent); color: #fff; filter: brightness(1.1); }
.pv-partie-btn:focus-visible { outline: var(--focus-ring); outline-offset: var(--focus-offset); }

@keyframes pv-partie-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: .4; }
}

.pv-partie-slide-enter-active { transition: opacity var(--t-slow) ease, transform var(--t-slow) ease; }
.pv-partie-slide-leave-active { transition: opacity var(--t-base) ease, transform var(--t-base) ease; }
.pv-partie-slide-enter-from,
.pv-partie-slide-leave-to { opacity: 0; transform: translateX(40px); }

@media (prefers-reduced-motion: reduce) {
  .pv-partie-dot { animation: none; }
  .pv-partie-slide-enter-active,
  .pv-partie-slide-leave-active { transition: none; }
}
</style>
