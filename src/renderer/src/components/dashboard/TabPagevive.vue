<!--
  TabPagevive : onglet Page vive du tableau de bord enseignant (etape C6 du pont).

  Les seances de quiz de la promo et le dernier point de la semaine, lus dans
  Page vive par le serveur avec la cle de la liaison (des agregats seulement,
  aucun pseudo) et dessines ici. Une seule serie (la reussite), en couleur
  d'accent ; le tableau des seances sert aussi de vue en table de la courbe.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Library, ExternalLink, RotateCw, Link2Off, AlertCircle, ChevronRight } from 'lucide-vue-next'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useAppStore } from '@/stores/app'
import type { PageviveSuivi } from '@/types'
import { PAGEVIVE_URL } from '@/utils/pagevive'
import {
  chronologique, resumer, pointsDeCourbe, morceaux, trace, aire, plusProche,
  datesALEcrire, proportions, pourcent, dateCourte, dateLongue, type Cadre,
} from '@/utils/pageviveSuivi'

const appStore = useAppStore()
const promoId = computed(() => appStore.activePromoId)

type Etat = 'chargement' | 'pret' | 'erreur' | 'sans-promo'
const etat = ref<Etat>('chargement')
const suivi = ref<PageviveSuivi | null>(null)
const erreur = ref<string | null>(null)
/** Actualisation en cours : l'ancien rendu reste, attenue (pas d'ecran vide). */
const actualisation = ref(false)
let derniere = 0
/** Seance sous le reticule (survol ou clavier). */
const actif = ref<number | null>(null)
/** Lignes du tableau depliees (questions a revoir). */
const ouvertes = ref<Set<string>>(new Set())

async function charger(): Promise<void> {
  const id = promoId.value
  if (!id) { suivi.value = null; etat.value = 'sans-promo'; return }
  const n = ++derniere
  if (!suivi.value) etat.value = 'chargement'
  actualisation.value = true
  try {
    const res = await window.api.getPageviveSuivi(id)
    if (n !== derniere) return
    if (!res?.ok) {
      erreur.value = res?.error || 'Page vive ne répond pas.'
      etat.value = 'erreur'
      return
    }
    suivi.value = res.data
    erreur.value = null
    etat.value = 'pret'
  } catch {
    if (n !== derniere) return
    erreur.value = 'Impossible de joindre le serveur.'
    etat.value = 'erreur'
  } finally {
    if (n === derniere) actualisation.value = false
  }
}

// Autre promo : rien de l'ancienne ne reste affiche (ni reticule ni lignes ouvertes).
watch(promoId, () => {
  suivi.value = null
  actif.value = null
  ouvertes.value = new Set()
  void charger()
}, { immediate: true })

const relie = computed(() => (suivi.value?.reliee ? suivi.value : null))
const site = computed(() => suivi.value?.site || PAGEVIVE_URL)
function ouvrirSite() { void window.api.openExternal(site.value) }

const seances = computed(() => relie.value?.seances ?? [])
const resume = computed(() => resumer(seances.value))
const point = computed(() => relie.value?.point ?? null)

// ── Courbe de reussite ─────────────────────────────────────────────────────
const HAUTEUR = 208
const courbeRef = ref<HTMLDivElement | null>(null)
const largeur = ref(640)
let observateur: ResizeObserver | null = null

watch(courbeRef, (el) => {
  observateur?.disconnect()
  if (!el) return
  largeur.value = el.clientWidth || largeur.value
  observateur = new ResizeObserver(([e]) => { largeur.value = Math.round(e.contentRect.width) })
  observateur.observe(el)
})
onBeforeUnmount(() => observateur?.disconnect())

const cadre = computed<Cadre>(() => ({ largeur: largeur.value, hauteur: HAUTEUR, gauche: 44, droite: 52, haut: 14, bas: 30 }))
const base = computed(() => cadre.value.hauteur - cadre.value.bas)
const chrono = computed(() => chronologique(seances.value))
const points = computed(() => pointsDeCourbe(chrono.value, cadre.value))
const traces = computed(() => morceaux(points.value))
const graduations = computed(() => [0, 0.5, 1].map((t) => ({
  t,
  y: cadre.value.haut + (1 - t) * (base.value - cadre.value.haut),
})))
const dates = computed(() => datesALEcrire(points.value.length, largeur.value - cadre.value.gauche - cadre.value.droite)
  .map((i) => points.value[i]))
/** Le dernier taux connu porte son etiquette en bout de courbe. */
const dernierPoint = computed(() => [...points.value].reverse().find((p) => p.y !== null) ?? null)

const pointActif = computed(() => (actif.value === null ? null : points.value[actif.value] ?? null))

function survol(e: PointerEvent) {
  const el = courbeRef.value
  if (!el || !points.value.length) return
  actif.value = plusProche(points.value, e.clientX - el.getBoundingClientRect().left)
}

/** Infobulle tenue dans le cadre. */
const styleInfobulle = computed(() => {
  const p = pointActif.value
  if (!p) return {}
  const LARGEUR = 200
  const gauche = Math.min(Math.max(p.x - LARGEUR / 2, 0), largeur.value - LARGEUR)
  return { left: `${gauche}px`, width: `${LARGEUR}px` }
})

const resumeCourbe = computed(() => {
  const r = resume.value
  return `Réussite par séance, ${chrono.value.length} séance${chrono.value.length > 1 ? 's' : ''}. Moyenne ${pourcent(r.reussiteMoyenne)}, dernière ${pourcent(r.derniere?.taux)}. Le détail est dans le tableau des séances.`
})

// ── Tableau ────────────────────────────────────────────────────────────────
function basculer(cle: string) {
  const s = new Set(ouvertes.value)
  if (s.has(cle)) s.delete(cle)
  else s.add(cle)
  ouvertes.value = s
}
const cleDe = (s: { date: string; titre: string }) => `${s.date}|${s.titre}`

/** La barre la plus longue laisse la place de son nombre au bout. */
const largeurBarre = (p: number) => `calc((100% - 36px) * ${p})`
</script>

<template>
  <div class="pvs-tab">
    <div class="pvs-header">
      <span class="pvs-header-icon" aria-hidden="true"><Library :size="18" /></span>
      <div class="pvs-header-text">
        <h2 class="pvs-title">Page vive</h2>
        <span v-if="relie" class="pvs-subtitle">{{ relie.espaceTitre }} · {{ relie.pagevivePromoNom }}</span>
        <span v-else class="pvs-subtitle">Séances de quiz et point de la semaine de la promo</span>
      </div>
      <div class="pvs-header-actions">
        <button v-if="etat === 'pret' && relie" class="pvs-btn" :disabled="actualisation" @click="charger">
          <RotateCw :size="13" /> Actualiser
        </button>
        <button class="pvs-btn" @click="ouvrirSite">
          pagevive.fr <ExternalLink :size="13" />
        </button>
      </div>
    </div>

    <div v-if="etat === 'chargement'" class="pvs-muted pvs-center">Lecture de Page vive…</div>

    <EmptyState
      v-else-if="etat === 'sans-promo'"
      :icon="Library"
      tone="muted"
      title="Choisissez une promo"
      subtitle="Le suivi affiché est celui de la promo active."
    />

    <EmptyState
      v-else-if="etat === 'erreur'"
      :icon="AlertCircle"
      tone="warning"
      title="Impossible de lire Page vive"
      :subtitle="erreur ?? ''"
    >
      <button class="pvs-btn" @click="charger"><RotateCw :size="13" /> Réessayer</button>
    </EmptyState>

    <EmptyState
      v-else-if="!relie"
      :icon="Link2Off"
      tone="muted"
      title="Cette promo n'est pas reliée à Page vive"
      subtitle="Reliez-la dans l'onglet Promotions avec votre clé Page vive (Réglages, Intégrations) : ses séances de quiz et ses points de la semaine apparaîtront ici."
    />

    <div v-else class="pvs-content" :class="{ 'pvs-content--maj': actualisation }">
      <!-- Chiffres cles -->
      <div class="pvs-kpis">
        <div class="pvs-kpi">
          <span class="pvs-kpi-label">Réussite à la dernière séance</span>
          <span class="pvs-kpi-value">{{ pourcent(resume.derniere?.taux) }}</span>
          <span class="pvs-kpi-sub">
            <template v-if="resume.derniere">{{ resume.derniere.titre }}, {{ dateCourte(resume.derniere.date) }}</template>
            <template v-else>Aucune séance</template>
          </span>
        </div>
        <div class="pvs-kpi">
          <span class="pvs-kpi-label">Réussite moyenne</span>
          <span class="pvs-kpi-value">{{ pourcent(resume.reussiteMoyenne) }}</span>
          <span class="pvs-kpi-sub">sur {{ resume.avecTaux }} séance{{ resume.avecTaux > 1 ? 's' : '' }}</span>
        </div>
        <div class="pvs-kpi">
          <span class="pvs-kpi-label">Participants par séance</span>
          <span class="pvs-kpi-value">{{ resume.participantsMoyens ?? '-' }}</span>
          <span class="pvs-kpi-sub">en moyenne</span>
        </div>
      </div>

      <!-- Courbe de reussite -->
      <section class="pvs-card">
        <header class="pvs-card-head">
          <h3 class="pvs-card-title">Réussite par séance</h3>
          <span class="pvs-card-sub">Part de bonnes réponses, des plus anciennes aux plus récentes</span>
        </header>

        <p v-if="!seances.length" class="pvs-muted">
          Aucune séance pour cette promo dans Page vive. Les quiz lancés pour la promo apparaîtront ici.
        </p>
        <p v-else-if="resume.avecTaux < 2" class="pvs-muted">
          Pas encore assez de séances pour une courbe : le détail est dans le tableau.
        </p>
        <div
          v-else
          ref="courbeRef"
          class="pvs-chart"
          @pointermove="survol"
          @pointerleave="actif = null"
        >
          <svg :width="largeur" :height="HAUTEUR" role="img" :aria-label="resumeCourbe">
            <g class="pvs-grid">
              <template v-for="g in graduations" :key="g.t">
                <line :x1="cadre.gauche" :x2="largeur - cadre.droite" :y1="g.y" :y2="g.y" />
                <text :x="cadre.gauche - 8" :y="g.y" text-anchor="end" dominant-baseline="middle" class="pvs-axis">
                  {{ pourcent(g.t) }}
                </text>
              </template>
            </g>

            <path v-for="(m, i) in traces" :key="`a${i}`" :d="aire(m, base)" class="pvs-area" />
            <path v-for="(m, i) in traces" :key="`l${i}`" :d="trace(m)" class="pvs-line" />

            <line
              v-if="pointActif"
              :x1="pointActif.x" :x2="pointActif.x" :y1="cadre.haut" :y2="base"
              class="pvs-crosshair"
            />

            <template v-for="p in points" :key="p.index">
              <circle
                v-if="p.y !== null"
                :cx="p.x" :cy="p.y"
                :r="actif === p.index ? 5 : 4"
                class="pvs-dot"
              />
            </template>

            <text
              v-if="dernierPoint && dernierPoint.y !== null"
              :x="dernierPoint.x + 10" :y="dernierPoint.y"
              dominant-baseline="middle"
              class="pvs-end-label"
            >{{ pourcent(dernierPoint.seance.taux) }}</text>

            <text
              v-for="(p, i) in dates" :key="`d${p.index}`"
              :x="p.x" :y="HAUTEUR - 8"
              :text-anchor="dates.length > 1 && i === 0 ? 'start' : dates.length > 1 && i === dates.length - 1 ? 'end' : 'middle'"
              class="pvs-axis"
            >{{ dateCourte(p.seance.date) }}</text>

            <!-- Cibles du clavier : une par seance -->
            <rect
              v-for="p in points" :key="`h${p.index}`"
              :x="p.x - 12" :y="cadre.haut" width="24" :height="base - cadre.haut"
              class="pvs-hit"
              tabindex="0"
              :aria-label="`${dateLongue(p.seance.date)}, ${p.seance.titre} : réussite ${pourcent(p.seance.taux)}, ${p.seance.participants} participants`"
              @focus="actif = p.index"
              @blur="actif = null"
            />
          </svg>

          <div v-if="pointActif" class="pvs-tooltip" :style="styleInfobulle" aria-hidden="true">
            <strong class="pvs-tooltip-value">
              {{ pointActif.seance.taux === null ? 'Réussite inconnue' : pourcent(pointActif.seance.taux) }}
            </strong>
            <span class="pvs-tooltip-title">{{ pointActif.seance.titre }}</span>
            <span class="pvs-tooltip-meta">{{ dateLongue(pointActif.seance.date) }}</span>
            <span class="pvs-tooltip-meta">{{ pointActif.seance.participants }} participant{{ pointActif.seance.participants > 1 ? 's' : '' }}</span>
          </div>
        </div>
      </section>

      <!-- Seances -->
      <section v-if="seances.length" class="pvs-card">
        <header class="pvs-card-head">
          <h3 class="pvs-card-title">Séances</h3>
          <span class="pvs-card-sub">Les {{ seances.length }} dernières, sans aucun résultat individuel</span>
        </header>
        <div class="pvs-table-wrap">
          <table class="pvs-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Quiz</th>
                <th scope="col" class="pvs-num">Participants</th>
                <th scope="col" class="pvs-num">Réussite</th>
                <th scope="col" class="pvs-num">XP</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="s in seances" :key="cleDe(s)">
                <tr>
                  <td class="pvs-nowrap">{{ dateCourte(s.date) }}</td>
                  <td>
                    <button
                      v-if="s.aRevoir.length"
                      class="pvs-row-toggle"
                      :aria-expanded="ouvertes.has(cleDe(s))"
                      @click="basculer(cleDe(s))"
                    >
                      <ChevronRight :size="13" class="pvs-chevron" :class="{ 'pvs-chevron--open': ouvertes.has(cleDe(s)) }" />
                      {{ s.titre }}
                      <span class="pvs-badge">{{ s.aRevoir.length }} à revoir</span>
                    </button>
                    <span v-else>{{ s.titre }}</span>
                  </td>
                  <td class="pvs-num">{{ s.participants }}</td>
                  <td class="pvs-num">{{ pourcent(s.taux) }}</td>
                  <td class="pvs-num">{{ s.xp ?? '-' }}</td>
                </tr>
                <tr v-if="ouvertes.has(cleDe(s))" class="pvs-row-detail">
                  <td colspan="5">
                    <ul class="pvs-revoir">
                      <li v-for="(q, i) in s.aRevoir" :key="i">
                        <span class="pvs-revoir-taux">{{ pourcent(q.taux) }}</span>
                        <span class="pvs-revoir-enonce">{{ q.enonce }}</span>
                        <span v-if="q.fausseFrequente" class="pvs-revoir-faux">Réponse fausse fréquente : {{ q.fausseFrequente }}</span>
                      </li>
                    </ul>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Point de la semaine -->
      <section class="pvs-card">
        <header class="pvs-card-head">
          <h3 class="pvs-card-title">{{ point?.titre ?? 'Point de la semaine' }}</h3>
          <span v-if="point" class="pvs-card-sub">
            <template v-if="point.closLe">Clos le {{ dateLongue(point.closLe) }}</template>
            <template v-if="point.telephones !== null"> · {{ point.telephones }} téléphone{{ point.telephones > 1 ? 's' : '' }}</template>
          </span>
        </header>

        <p v-if="!point" class="pvs-muted">
          Aucun point de la semaine rangé dans l'espace pour l'instant.
        </p>
        <div v-else class="pvs-point">
          <div v-if="point.meteo" class="pvs-block">
            <h4 class="pvs-block-title">Météo</h4>
            <ul class="pvs-bars">
              <li
                v-for="(cran, i) in point.meteo.crans"
                :key="cran"
                class="pvs-bar-row"
                :title="`${cran} : ${point.meteo.totaux[i]} réponse${point.meteo.totaux[i] > 1 ? 's' : ''}`"
              >
                <span class="pvs-bar-label">{{ cran }}</span>
                <span class="pvs-bar-track">
                  <span class="pvs-bar" :style="{ width: largeurBarre(proportions(point.meteo.totaux)[i]) }" />
                  <span class="pvs-bar-value">{{ point.meteo.totaux[i] }}</span>
                </span>
              </li>
            </ul>
          </div>

          <div v-if="point.nuage.length" class="pvs-block">
            <h4 class="pvs-block-title">Mots les plus cités</h4>
            <ul class="pvs-words">
              <li v-for="m in point.nuage" :key="m.mot" class="pvs-word">
                {{ m.mot }} <span class="pvs-word-n">{{ m.nombre }}</span>
              </li>
            </ul>
          </div>

          <div v-for="(q, qi) in point.duJour" :key="qi" class="pvs-block">
            <h4 class="pvs-block-title">{{ q.question }}</h4>
            <ul v-if="q.options && q.totaux" class="pvs-bars">
              <li
                v-for="(opt, i) in q.options"
                :key="opt"
                class="pvs-bar-row"
                :title="`${opt} : ${q.totaux[i]}`"
              >
                <span class="pvs-bar-label">{{ opt }}</span>
                <span class="pvs-bar-track">
                  <span class="pvs-bar" :style="{ width: largeurBarre(proportions(q.totaux)[i]) }" />
                  <span class="pvs-bar-value">{{ q.totaux[i] }}</span>
                </span>
              </li>
            </ul>
            <ul v-if="q.nuage.length" class="pvs-words">
              <li v-for="m in q.nuage" :key="m.mot" class="pvs-word">
                {{ m.mot }} <span class="pvs-word-n">{{ m.nombre }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.pvs-tab { display: flex; flex-direction: column; gap: 14px; }

.pvs-header { display: flex; align-items: center; gap: 10px; color: var(--text-primary); flex-wrap: wrap; }
.pvs-header-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; border-radius: var(--radius);
  background: rgba(var(--accent-rgb), .12); color: var(--accent);
}
.pvs-header-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.pvs-title { font-size: var(--text-lg); font-weight: 700; margin: 0; }
.pvs-subtitle { font-size: var(--text-sm); color: var(--text-secondary); }
.pvs-header-actions { display: flex; gap: var(--space-sm); }

.pvs-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: var(--radius-sm);
  border: 1px solid var(--border); background: transparent;
  color: var(--text-secondary); font-family: var(--font); font-size: var(--text-sm); font-weight: 600;
  cursor: pointer; white-space: nowrap;
}
.pvs-btn:hover:not(:disabled) { background: var(--bg-hover); color: var(--text-primary); }
.pvs-btn:disabled { opacity: .4; cursor: not-allowed; }
.pvs-btn:focus-visible { outline: var(--focus-ring); outline-offset: var(--focus-offset); }

.pvs-muted { color: var(--text-muted); font-size: var(--text-sm); margin: 0; }
.pvs-center { padding: 40px 0; text-align: center; }

.pvs-content { display: flex; flex-direction: column; gap: 14px; transition: opacity var(--t-base); }
.pvs-content--maj { opacity: .6; }

/* Chiffres cles */
.pvs-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.pvs-kpi {
  display: flex; flex-direction: column; gap: 2px;
  padding: 14px 16px; border-radius: var(--radius-lg);
  background: var(--bg-elevated); border: 1px solid var(--border);
  min-width: 0;
}
.pvs-kpi-label { font-size: var(--text-sm); color: var(--text-secondary); }
.pvs-kpi-value { font-size: var(--text-2xl); font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.pvs-kpi-sub { font-size: var(--text-xs); color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Cartes */
.pvs-card {
  padding: 16px; border-radius: var(--radius-lg);
  background: var(--bg-elevated); border: 1px solid var(--border);
  display: flex; flex-direction: column; gap: 12px; min-width: 0;
}
.pvs-card-head { display: flex; flex-direction: column; gap: 2px; }
.pvs-card-title { margin: 0; font-size: var(--text-md); font-weight: 700; color: var(--text-primary); }
.pvs-card-sub { font-size: var(--text-xs); color: var(--text-muted); }

/* Courbe */
.pvs-chart { position: relative; width: 100%; }
.pvs-chart svg { display: block; overflow: visible; }
.pvs-grid line { stroke: var(--border); stroke-width: 1; shape-rendering: crispEdges; }
.pvs-axis { fill: var(--text-muted); font-size: var(--text-xs); font-variant-numeric: tabular-nums; }
.pvs-area { fill: rgba(var(--accent-rgb), .1); stroke: none; }
.pvs-line { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.pvs-dot { fill: var(--accent); stroke: var(--bg-elevated); stroke-width: 2; }
.pvs-crosshair { stroke: var(--text-muted); stroke-width: 1; shape-rendering: crispEdges; }
.pvs-end-label { fill: var(--text-primary); font-size: var(--text-sm); font-weight: 700; }
.pvs-hit { fill: transparent; outline: none; cursor: crosshair; }
.pvs-hit:focus-visible { stroke: var(--accent); stroke-width: 1; }

.pvs-tooltip {
  position: absolute; top: 0;
  display: flex; flex-direction: column; gap: 2px;
  padding: 8px 10px; border-radius: var(--radius-sm);
  background: var(--bg-modal); border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
  pointer-events: none;
}
.pvs-tooltip-value { font-size: var(--text-md); color: var(--text-primary); }
.pvs-tooltip-title { font-size: var(--text-sm); color: var(--text-secondary); overflow-wrap: anywhere; }
.pvs-tooltip-meta { font-size: var(--text-xs); color: var(--text-muted); }

/* Tableau */
.pvs-table-wrap { overflow-x: auto; }
.pvs-table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); color: var(--text-secondary); }
.pvs-table th {
  text-align: left; font-size: var(--text-2xs); font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
  color: var(--text-muted); padding: 6px 8px; border-bottom: 1px solid var(--border);
}
.pvs-table td { padding: 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
.pvs-table tbody tr:last-child td { border-bottom: none; }
.pvs-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pvs-table th.pvs-num { text-align: right; }
.pvs-nowrap { white-space: nowrap; }
.pvs-row-toggle {
  display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding: 0; border: none; background: none; cursor: pointer;
  color: var(--text-primary); font: inherit; text-align: left;
}
.pvs-row-toggle:focus-visible { outline: var(--focus-ring); outline-offset: var(--focus-offset); }
.pvs-chevron { color: var(--text-muted); transition: transform var(--t-fast); flex-shrink: 0; }
.pvs-chevron--open { transform: rotate(90deg); }
.pvs-badge {
  font-size: var(--text-2xs); font-weight: 700; padding: 1px 6px; border-radius: var(--radius-xs);
  background: rgba(var(--accent-rgb), .15); color: var(--accent);
}
.pvs-row-detail td { background: var(--bg-hover); }
.pvs-revoir { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.pvs-revoir li { display: grid; grid-template-columns: 48px 1fr; column-gap: 10px; row-gap: 2px; }
.pvs-revoir-taux { font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; text-align: right; }
.pvs-revoir-enonce { color: var(--text-primary); overflow-wrap: anywhere; }
.pvs-revoir-faux { grid-column: 2; font-size: var(--text-xs); color: var(--text-muted); overflow-wrap: anywhere; }

/* Point de la semaine */
.pvs-point { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px 24px; }
.pvs-block { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pvs-block-title { margin: 0; font-size: var(--text-sm); font-weight: 700; color: var(--text-primary); overflow-wrap: anywhere; }
.pvs-bars { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.pvs-bar-row { display: grid; grid-template-columns: minmax(70px, 30%) 1fr; align-items: center; gap: 10px; }
.pvs-bar-label { font-size: var(--text-sm); color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pvs-bar-track { display: flex; align-items: center; gap: 6px; min-width: 0; }
.pvs-bar {
  height: 12px; min-width: 2px; flex: 0 0 auto;
  background: var(--accent); border-radius: 0 4px 4px 0;
}
.pvs-bar-value { font-size: var(--text-xs); font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.pvs-words { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.pvs-word {
  display: inline-flex; align-items: baseline; gap: 6px;
  padding: 3px 10px; border-radius: var(--radius-xl);
  background: var(--bg-hover); border: 1px solid var(--border);
  font-size: var(--text-sm); color: var(--text-primary);
}
.pvs-word-n { font-size: var(--text-xs); color: var(--text-muted); font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  .pvs-content, .pvs-chevron { transition: none; }
}
</style>
