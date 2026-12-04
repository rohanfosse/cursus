<!--
  PageviveView : l'espace Page vive de la promo, dans Cursus (etape C4 du pont).

  Le contenu pedagogique vit dans Page vive ; Cursus l'affiche en lecture,
  sans rien en garder. L'adresse vient d'un laissez-passer demande par le
  serveur (usePageviveEspace). Dans l'application, un <webview> (une page de
  file:// ne peut pas etre declaree dans le frame-ancestors de Page vive) ;
  dans la version web, une iframe. Les cours et le parcours se suivent sur
  pagevive.fr, dans le navigateur.
-->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ExternalLink, RotateCw, Library, Link2Off, AlertCircle } from 'lucide-vue-next'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import MobileMenuButton from '@/components/layout/MobileMenuButton.vue'
import { useAppStore } from '@/stores/app'
import { usePageviveEspace } from '@/composables/usePageviveEspace'

const appStore = useAppStore()
const pv = usePageviveEspace()
const isWeb = window.api.platform === 'web'

const cadre = ref<HTMLDivElement | null>(null)
const pageChargee = ref(false)

const estEtudiant = computed(() => appStore.isStudent)
const promoId = computed(() => (estEtudiant.value ? null : appStore.activePromoId))

function ouvrir() {
  pageChargee.value = false
  void pv.ouvrir(promoId.value, estEtudiant.value)
}

function ouvrirSite() {
  void window.api.openExternal(pv.site.value)
}

/**
 * <webview> cree a la main : Vue le prendrait pour un composant. Le processus
 * principal lui impose sa session, retire tout preload et refuse une autre
 * origine que Page vive (src/main/pagevive.ts).
 */
function monterWebview(src: string) {
  const el = document.createElement('webview')
  el.setAttribute('partition', 'persist:pagevive')
  el.setAttribute('allowpopups', '')
  el.setAttribute('src', src)
  el.className = 'pv-page'
  el.addEventListener('did-stop-loading', () => { pageChargee.value = true })
  cadre.value?.replaceChildren(el)
}

watch(() => pv.adresse.value, async (src) => {
  if (isWeb) return
  await nextTick()
  if (src) monterWebview(src)
  else cadre.value?.replaceChildren()
})
watch(promoId, ouvrir)
onMounted(ouvrir)

const sousTitre = computed(() => {
  if (pv.etat.value === 'pret' && pv.espaceTitre.value) return pv.espaceTitre.value
  return 'Espace de la promo'
})
</script>

<template>
  <div class="pagevive-view">
    <UiPageHeader title="Page vive" :subtitle="sousTitre" wrap>
      <template #leading>
        <MobileMenuButton />
        <span class="pv-head-icon" aria-hidden="true">
          <Library :size="18" />
        </span>
      </template>
      <template #actions>
        <button
          v-if="pv.etat.value === 'pret'"
          class="pv-btn"
          title="Recharger l'espace"
          @click="ouvrir"
        >
          <RotateCw :size="14" /> Recharger
        </button>
        <button class="pv-btn pv-btn--accent" @click="ouvrirSite">
          Parcours sur pagevive.fr <ExternalLink :size="14" />
        </button>
      </template>
    </UiPageHeader>

    <div class="pv-body">
      <div v-if="pv.etat.value === 'chargement' || pv.etat.value === 'repos'" class="pv-center">
        <span class="pv-muted">Ouverture de l'espace…</span>
      </div>

      <EmptyState
        v-else-if="pv.etat.value === 'non-reliee'"
        :icon="Link2Off"
        size="lg"
        tone="muted"
        title="Cette promo n'est pas encore reliée à Page vive"
        :subtitle="estEtudiant
          ? 'Ton enseignant peut la relier depuis son tableau de bord. En attendant, les cours sont sur pagevive.fr.'
          : 'Relie-la depuis le tableau de bord, onglet Promotions, avec ta clé Page vive (Réglages, Intégrations).'"
      />

      <EmptyState
        v-else-if="pv.etat.value === 'sans-promo'"
        :icon="Library"
        size="lg"
        tone="muted"
        title="Choisis une promo"
        subtitle="L'espace affiché est celui de la promo active."
      />

      <EmptyState
        v-else-if="pv.etat.value === 'erreur'"
        :icon="AlertCircle"
        size="lg"
        tone="warning"
        title="Impossible d'ouvrir l'espace"
        :subtitle="pv.erreur.value ?? ''"
      >
        <button class="pv-btn" @click="ouvrir"><RotateCw :size="14" /> Réessayer</button>
      </EmptyState>

      <div v-else class="pv-frame">
        <span v-if="!pageChargee" class="pv-muted pv-loading">Chargement de Page vive…</span>
        <iframe
          v-if="isWeb && pv.adresse.value"
          :key="pv.adresse.value"
          :src="pv.adresse.value"
          class="pv-page"
          title="Espace Page vive de la promo"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          allow="fullscreen"
          referrerpolicy="strict-origin"
          @load="pageChargee = true"
        />
        <div v-else ref="cadre" class="pv-webview-host" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.pagevive-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: var(--bg-canvas, var(--bg-main));
}

.pv-head-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius);
  background: rgba(var(--accent-rgb), .12);
  color: var(--accent);
}

.pv-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.pv-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pv-muted { color: var(--text-muted); font-size: 13px; }

.pv-frame {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
}

.pv-loading {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
}

.pv-webview-host { flex: 1; display: flex; }

.pv-page,
.pv-webview-host :deep(.pv-page) {
  flex: 1;
  width: 100%;
  height: 100%;
  border: 0;
  background: #fff;
}

.pv-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-hover);
  color: var(--text-secondary);
  border: 1px solid var(--border-input);
  cursor: pointer;
  font-family: var(--font);
  white-space: nowrap;
}
.pv-btn:hover { background: var(--bg-elevated); color: var(--text-primary); }
.pv-btn--accent { background: var(--accent); color: #fff; border-color: var(--accent); }
.pv-btn--accent:hover { opacity: .9; background: var(--accent); color: #fff; }
</style>
