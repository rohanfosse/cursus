<!--
  PageviveView : l'espace Page vive de la promo, dans Cursus (etape C4 du pont).

  Le contenu pedagogique vit dans Page vive ; Cursus l'affiche en lecture,
  sans rien en garder. L'adresse vient d'un laissez-passer demande par le
  serveur (usePageviveEspace). Dans l'application, un <webview> (une page de
  file:// ne peut pas etre declaree dans le frame-ancestors de Page vive) ;
  dans la version web, une iframe. Les cours et le parcours se suivent sur
  pagevive.fr, dans le navigateur.

  Avec ?partie=<code> (banniere « Quiz en cours », etape C5), le panneau
  affiche la partie (/jouer/<code>?integre=1), pseudo prerempli avec le
  prenom ; aucun laissez-passer n'est alors demande.

  Vue prof : Page vive montre l'espace en prof a son proprietaire connecte,
  jamais a un laissez-passer. Dans l'application, l'equipe ouvre donc
  l'espace lui-meme, apres s'etre connectee a Page vive dans le panneau ; la
  session reste dans la partition du <webview> et Cursus l'efface a sa
  deconnexion (clearAuth). Sur le web, l'iframe n'a jamais les cookies de
  Page vive : la version prof s'ouvre dans un nouvel onglet.
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ExternalLink, RotateCw, Library, Link2Off, AlertCircle, Zap, ArrowLeft, LogOut, KeyRound } from 'lucide-vue-next'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import MobileMenuButton from '@/components/layout/MobileMenuButton.vue'
import { useAppStore } from '@/stores/app'
import { usePageviveEspace, adresseDeConnexion } from '@/composables/usePageviveEspace'
import { usePagevivePartie, adresseDeLaPartie, prenomDe } from '@/composables/usePagevivePartie'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()
const pv = usePageviveEspace()
const partie = usePagevivePartie()
const isWeb = window.api.platform === 'web'

const cadre = ref<HTMLDivElement | null>(null)
const pageChargee = ref(false)
/** Incremente pour recharger la partie (son adresse ne change pas). */
const recharge = ref(0)

const estEtudiant = computed(() => appStore.isStudent)
const promoId = computed(() => (estEtudiant.value ? null : appStore.activePromoId))
/** L'equipe, dans l'application : l'espace en prof, avec la session Page vive du panneau. */
const vueProf = computed(() => !estEtudiant.value && !isWeb)
/**
 * L'equipe sans compte Page vive (un intervenant) garde l'espace en eleve,
 * par laissez-passer, comme avant la vue prof. Seulement sans session : avec
 * elle, Page vive reconnaitrait le prof meme derriere un laissez-passer.
 */
const enEleve = ref(false)

/** Code de la partie demandee par la banniere (?partie=), s'il est bien forme. */
const codePartie = computed(() => {
  const c = route.query.partie
  return typeof c === 'string' && /^[A-Za-z0-9]{4,12}$/.test(c) ? c : null
})
const adresseJeu = computed(() => codePartie.value
  ? adresseDeLaPartie(partie.site.value, codePartie.value, prenomDe(appStore.currentUser?.name))
  : null)
const adresseAffichee = computed(() => adresseJeu.value ?? (pv.etat.value === 'pret' ? pv.adresse.value : null))
const etat = computed(() => (adresseJeu.value ? 'pret' : pv.etat.value))

/** Partie en cours a proposer en haut de l'espace (etudiant, hors partie). */
const partieAProposer = computed(() => (estEtudiant.value && !codePartie.value ? partie.partie.value : null))

function ouvrir() {
  pageChargee.value = false
  if (vueProf.value && !enEleve.value) void pv.ouvrirEnProf(promoId.value)
  else void pv.ouvrir(promoId.value, estEtudiant.value)
}

function basculerEnEleve(oui: boolean) {
  enEleve.value = oui
  ouvrir()
}

/** Vue prof : oublie la session Page vive du panneau, qui revient a la connexion. */
async function deconnecterPagevive() {
  await window.api.oublierPagevive().catch(() => {})
  ouvrir()
}

/** Equipe sur le web : la version prof dans un nouvel onglet, ou Page vive reconnait sa session. */
async function ouvrirVersionProf() {
  if (!promoId.value) return
  const res = await window.api.getPageviveEspaceProf(promoId.value).catch(() => null)
  if (res?.ok && res.data.reliee) void window.api.openExternal(adresseDeConnexion(res.data.site, res.data.espace))
  else void window.api.openExternal(pv.site.value)
}

function recharger() {
  pageChargee.value = false
  if (adresseJeu.value) recharge.value++
  else ouvrir()
}

function jouer(code: string) {
  partie.ignorer()
  void router.push({ name: 'pagevive', query: { partie: code } })
}

function revenirALEspace() {
  void router.replace({ name: 'pagevive' })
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
  // Connexion faite (ou session expiree) dans le panneau : le bouton suit.
  if (vueProf.value) el.addEventListener('did-navigate', () => { void pv.verifierSession() })
  cadre.value?.replaceChildren(el)
}

watch([adresseAffichee, recharge], async ([src]) => {
  if (isWeb) return
  pageChargee.value = false
  await nextTick()
  if (src) monterWebview(src)
  else cadre.value?.replaceChildren()
})
// Un laissez-passer sert une fois : il n'en faut un que pour afficher l'espace.
watch([promoId, codePartie], () => { if (!codePartie.value) ouvrir() }, { immediate: true })
watch(promoId, () => { enEleve.value = false })

const sousTitre = computed(() => {
  if (codePartie.value) {
    const p = partie.partie.value
    return p && p.code === codePartie.value ? `Quiz : ${p.titre}` : 'Quiz en direct'
  }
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
        <button v-if="codePartie" class="pv-btn" @click="revenirALEspace">
          <ArrowLeft :size="14" /> Revenir à l'espace
        </button>
        <button
          v-if="vueProf && !codePartie && etat === 'pret' && pv.connecte.value"
          class="pv-btn"
          title="Oublier la session Page vive de ce panneau"
          @click="deconnecterPagevive"
        >
          <LogOut :size="14" /> Déconnecter Page vive
        </button>
        <button
          v-if="isWeb && !estEtudiant && !codePartie && etat === 'pret'"
          class="pv-btn"
          title="Sur le web, Page vive ne peut pas vous reconnaître dans Cursus : la version prof s'ouvre dans un nouvel onglet."
          @click="ouvrirVersionProf"
        >
          Version prof <ExternalLink :size="14" />
        </button>
        <button
          v-if="etat === 'pret'"
          class="pv-btn"
          :title="codePartie ? 'Recharger la partie' : 'Recharger l\'espace'"
          @click="recharger"
        >
          <RotateCw :size="14" /> Recharger
        </button>
        <button class="pv-btn pv-btn--accent" @click="ouvrirSite">
          Parcours sur pagevive.fr <ExternalLink :size="14" />
        </button>
      </template>
    </UiPageHeader>

    <div v-if="partieAProposer" class="pv-partie-bar" role="status">
      <span class="pv-partie-dot" aria-hidden="true" />
      <Zap :size="14" class="pv-partie-icon" aria-hidden="true" />
      <span class="pv-partie-text">Quiz en cours : <strong>{{ partieAProposer.titre }}</strong></span>
      <button class="pv-btn pv-btn--accent" @click="jouer(partieAProposer.code)">Jouer</button>
    </div>

    <div v-if="vueProf && !codePartie && etat === 'pret' && enEleve" class="pv-prof-bar" role="note">
      <span class="pv-prof-text">Vous voyez l'espace comme un élève.</span>
      <button class="pv-btn" @click="basculerEnEleve(false)">Revenir à la vue prof</button>
    </div>
    <div v-else-if="vueProf && !codePartie && etat === 'pret' && !pv.connecte.value" class="pv-prof-bar" role="note">
      <KeyRound :size="14" class="pv-prof-icon" aria-hidden="true" />
      <span class="pv-prof-text">
        Connectez-vous à Page vive pour voir l'espace en prof. La session reste dans
        l'application et s'efface quand vous vous déconnectez de Cursus.
      </span>
      <button class="pv-btn" @click="basculerEnEleve(true)">Voir comme un élève</button>
    </div>

    <div class="pv-body">
      <div v-if="etat === 'chargement' || etat === 'repos'" class="pv-center">
        <span class="pv-muted">Ouverture de l'espace…</span>
      </div>

      <EmptyState
        v-else-if="etat === 'non-reliee'"
        :icon="Link2Off"
        size="lg"
        tone="muted"
        title="Cette promo n'est pas encore reliée à Page vive"
        :subtitle="estEtudiant
          ? 'Votre enseignant peut la relier depuis son tableau de bord. En attendant, les cours sont sur pagevive.fr.'
          : 'Reliez-la depuis le tableau de bord, onglet Promotions, avec votre clé Page vive (Réglages, Intégrations).'"
      />

      <EmptyState
        v-else-if="etat === 'sans-promo'"
        :icon="Library"
        size="lg"
        tone="muted"
        title="Choisissez une promo"
        subtitle="L'espace affiché est celui de la promo active."
      />

      <EmptyState
        v-else-if="etat === 'erreur'"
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
          v-if="isWeb && adresseAffichee"
          :key="`${adresseAffichee}|${recharge}`"
          :src="adresseAffichee"
          class="pv-page"
          :title="codePartie ? 'Quiz Page vive' : 'Espace Page vive de la promo'"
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

.pv-partie-bar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  border-bottom: 1px solid var(--border);
  background: rgba(var(--accent-rgb), .08);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}
.pv-partie-bar strong { color: var(--text-primary); }
.pv-partie-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pv-partie-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--color-danger);
  animation: pv-partie-pulse 2s infinite;
}
.pv-partie-icon { color: var(--accent); flex-shrink: 0; }
@keyframes pv-partie-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: .4; }
}
@media (prefers-reduced-motion: reduce) {
  .pv-partie-dot { animation: none; }
}

.pv-prof-bar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  border-bottom: 1px solid var(--border);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}
.pv-prof-icon { color: var(--text-muted); flex-shrink: 0; }
.pv-prof-text { flex: 1; min-width: 0; }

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
