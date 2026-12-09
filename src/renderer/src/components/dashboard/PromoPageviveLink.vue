<!--
  PromoPageviveLink : liaison d'une promo Cursus avec une promo et un espace
  Page vive (etape C3 du pont), sur la carte de promo du tableau de bord.
  Autonome : charge sa liaison, la liste Page vive (par la cle de
  l'enseignant) et se cache si l'enseignant ne gere pas la promo.
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Link2 } from 'lucide-vue-next'
import { usePageviveCle } from '@/composables/usePageviveCle'
import { useToast } from '@/composables/useToast'
import type { PageviveLiaison, PagevivePromo } from '@/types'

const props = defineProps<{ promoId: number }>()

const pv = usePageviveCle()
const { showToast } = useToast()

const masque = ref(true)
const liaison = ref<PageviveLiaison | null>(null)
const edition = ref(false)
const promos = ref<PagevivePromo[]>([])
const chargement = ref(false)
const erreur = ref<string | null>(null)
const enregistrement = ref(false)

interface Choix { pagevivePromoId: string; espace: string }
const choix = ref<Choix | null>(null)

/** Une option par espace : la correspondance est 1 promo + 1 espace. */
const options = computed(() => promos.value.flatMap((p) => p.espaces.map((e) => ({
  cle: `${p.id}/${e.nom}`,
  valeur: { pagevivePromoId: p.id, espace: e.nom } as Choix,
  libelle: `${p.nom} · ${e.titre}${p.archivee ? ' (archivée)' : ''}`,
}))))

async function chargerLiaison() {
  try {
    const res = await window.api.getPageviveLiaison(props.promoId)
    // Refus (promo d'un autre enseignant) ou serveur injoignable : rien a montrer.
    masque.value = !res?.ok
    liaison.value = res?.ok ? res.data.liaison : null
  } catch {
    masque.value = true
  }
}

async function ouvrirEdition() {
  edition.value = true
  erreur.value = null
  chargement.value = true
  try {
    const res = await window.api.getPagevivePromos()
    if (!res?.ok) {
      erreur.value = res?.error || 'Page vive ne répond pas.'
      return
    }
    promos.value = res.data.promos
    const actuel = options.value.find((o) => o.valeur.pagevivePromoId === liaison.value?.pagevivePromoId
      && o.valeur.espace === liaison.value?.espace)
    choix.value = actuel?.valeur ?? null
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

async function relier() {
  if (!choix.value) return
  enregistrement.value = true
  try {
    const res = await window.api.setPageviveLiaison(props.promoId, choix.value.pagevivePromoId, choix.value.espace)
    if (!res?.ok) {
      showToast(res?.error || 'Liaison impossible.', 'error')
      return
    }
    liaison.value = res.data.liaison
    edition.value = false
    showToast(`Promo reliée à l'espace « ${res.data.liaison.espaceTitre} ».`, 'success')
  } catch {
    showToast('Impossible de joindre le serveur.', 'error')
  } finally {
    enregistrement.value = false
  }
}

async function delier() {
  try {
    const res = await window.api.deletePageviveLiaison(props.promoId)
    if (!res?.ok) {
      showToast(res?.error || 'Erreur', 'error')
      return
    }
    liaison.value = null
    showToast('Promo déliée de Page vive.', 'success')
  } catch {
    showToast('Impossible de joindre le serveur.', 'error')
  }
}

onMounted(() => {
  void chargerLiaison()
  if (!pv.chargee.value) void pv.refresh()
})
watch(() => props.promoId, () => { edition.value = false; void chargerLiaison() })
// Cle ajoutee, remplacee ou retiree : des liaisons ont pu disparaitre.
watch(pv.version, () => { edition.value = false; void chargerLiaison() })
</script>

<template>
  <div v-if="!masque" class="pvl">
    <span class="pvl-label">Page vive</span>

    <template v-if="!edition">
      <template v-if="liaison">
        <span class="pvl-value">{{ liaison.pagevivePromoNom }} · {{ liaison.espaceTitre }}</span>
        <span v-if="liaison.enseignantNom" class="pvl-meta">par {{ liaison.enseignantNom }}</span>
        <button v-if="pv.cle.value" class="pvl-btn" @click="ouvrirEdition">Changer</button>
        <button class="pvl-btn pvl-btn--danger" @click="delier">Délier</button>
      </template>
      <template v-else-if="pv.cle.value">
        <span class="pvl-meta">Non reliée</span>
        <button class="pvl-btn pvl-btn--accent" @click="ouvrirEdition">
          <Link2 :size="11" /> Relier
        </button>
      </template>
      <span v-else-if="pv.chargee.value" class="pvl-meta">
        Pour relier cette promo, ajoutez votre clé Page vive dans Réglages, Intégrations.
      </span>
    </template>

    <template v-else>
      <span v-if="chargement" class="pvl-meta">Chargement…</span>
      <span v-else-if="erreur" class="pvl-meta pvl-erreur">{{ erreur }}</span>
      <template v-else-if="options.length">
        <select v-model="choix" class="pvl-select" aria-label="Espace Page vive de la promo">
          <option :value="null" disabled>Choisir un espace</option>
          <option v-for="o in options" :key="o.cle" :value="o.valeur">{{ o.libelle }}</option>
        </select>
        <button class="pvl-btn pvl-btn--accent" :disabled="!choix || enregistrement" @click="relier">
          {{ enregistrement ? '…' : 'Relier' }}
        </button>
      </template>
      <span v-else class="pvl-meta">Aucun espace rattaché à une promo dans votre compte Page vive.</span>
      <button class="pvl-btn" @click="edition = false">Annuler</button>
    </template>
  </div>
</template>

<style scoped>
.pvl {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  font-size: 11px; color: var(--text-secondary);
}
.pvl-label { font-weight: 700; color: var(--text-primary); }
.pvl-value { color: var(--text-primary); }
.pvl-meta { color: var(--text-muted); }
.pvl-erreur { color: var(--color-danger); }
.pvl-select {
  font-size: 11px; padding: 2px 6px; max-width: 280px;
  background: var(--bg-input); color: var(--text-primary);
  border: 1px solid var(--border-input); border-radius: var(--radius-xs);
  font-family: var(--font);
}
.pvl-btn {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: var(--radius-xs);
  background: var(--bg-hover); color: var(--text-secondary);
  border: 1px solid var(--border-input); cursor: pointer; font-family: var(--font);
  transition: all var(--t-fast); white-space: nowrap;
}
.pvl-btn:hover:not(:disabled) { background: var(--bg-elevated); color: var(--text-primary); }
.pvl-btn:disabled { opacity: .5; cursor: not-allowed; }
.pvl-btn--accent { background: var(--accent); color: #fff; border-color: var(--accent); }
.pvl-btn--accent:hover:not(:disabled) { opacity: .9; background: var(--accent); color: #fff; }
.pvl-btn--danger { color: var(--color-danger); }
</style>
