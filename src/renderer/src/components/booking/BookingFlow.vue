<script setup lang="ts">
/**
 * BookingFlow.vue — composant partage pour les 3 pages publiques de RDV.
 *
 * Layout type Calendly :
 * - Step 'calendar' : 2 colonnes desktop. Gauche = recap (host, titre, duree,
 *   visio, description). Droite = calendrier mensuel + slots du jour selectionne.
 * - Step 'details'  : 2 colonnes. Gauche = recap RDV (date/heure choisie + bouton
 *   modifier). Droite = formulaire (email pre-rempli si token, captcha si event,
 *   tuteur si tripartite).
 * - Step 'confirmation' : centre, grand check vert + boutons ICS / visio.
 *
 * Le composant est volontairement controle de l'exterieur (slots, info,
 * selectedSlot, step, etc. sont des props). Les vues parentes pilotent leurs
 * composables (usePublicBooking, useCampaignBooking) et passent l'etat ici.
 */
import { computed, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import {
  Calendar, Clock, Globe, Video, ChevronLeft, ChevronRight, Check, ArrowLeft,
  User, Download, AlertCircle, Loader2,
} from 'lucide-vue-next'
import type {
  BookingFlowSlot as Slot,
  BookingFlowInfo,
  BookingFlowResult,
  BookingFlowSubmitPayload,
} from '@/components/booking/bookingFlow.types'
import {
  toIso, fmtDateLong, fmtTime, detectUserTimezone, bookingErrorTitle,
  DAY_INITIALS_FR,
} from '@/utils/bookingHelpers'

const props = withDefaults(defineProps<{
  info: BookingFlowInfo | null
  slots: Slot[]
  selectedSlot: Slot | null
  step: 'calendar' | 'details' | 'confirmation'
  loading: boolean
  error?: string
  errorCode?: string
  result?: BookingFlowResult | null
  /** URL pour telecharger l'ICS (token et event). En mode campagne, l'ICS est
   *  attache au mail donc on n'affiche pas le bouton. */
  icsUrl?: string | null
  /** Site key Turnstile (uniquement mode 'event'). Si vide, pas de captcha. */
  captchaSiteKey?: string
  /** Permet de masquer le champ email cote attendee (deja pre-identifie). */
  attendeeIdentified?: boolean
  submitting?: boolean
}>(), {
  error: '',
  errorCode: '',
  result: null,
  icsUrl: null,
  captchaSiteKey: '',
  attendeeIdentified: false,
  submitting: false,
})

const emit = defineEmits<{
  (e: 'select-slot', slot: Slot): void
  (e: 'back-to-calendar'): void
  (e: 'submit-details', payload: BookingFlowSubmitPayload): void
}>()

// ── Calendrier mensuel ─────────────────────────────────────────────────

const currentMonth = ref(initialMonth())

function initialMonth() {
  const today = new Date()
  return new Date(today.getFullYear(), today.getMonth(), 1)
}

const monthLabel = computed(() => {
  return currentMonth.value.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
})

const todayIso = new Date().toISOString().slice(0, 10)

/** Map "YYYY-MM-DD" -> nb de slots dispo. Utilise pour griser les jours sans slot. */
const slotsByDate = computed<Record<string, Slot[]>>(() => {
  const m: Record<string, Slot[]> = {}
  for (const s of props.slots) (m[s.date] ??= []).push(s)
  return m
})

interface MonthCell { iso: string; day: number; inMonth: boolean; hasSlots: boolean; isPast: boolean; isToday: boolean }

const monthGrid = computed<MonthCell[]>(() => {
  const m = currentMonth.value
  const year = m.getFullYear()
  const month = m.getMonth()
  const firstOfMonth = new Date(year, month, 1)
  // Lundi = 1, Dimanche = 0. On veut que la semaine commence le lundi.
  const dayOfWeek = firstOfMonth.getDay()
  const offsetMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const start = new Date(year, month, 1 - offsetMonday)
  const cells: MonthCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const iso = toIso(d)
    cells.push({
      iso,
      day: d.getDate(),
      inMonth: d.getMonth() === month,
      hasSlots: !!slotsByDate.value[iso],
      isPast: iso < todayIso,
      isToday: iso === todayIso,
    })
  }
  return cells
})

const selectedDate = ref<string>('')

// Selectionne automatiquement la 1ere date avec slots quand on charge ou change de mois
watch([() => props.slots, () => props.step], () => {
  if (props.step !== 'calendar') return
  if (selectedDate.value && slotsByDate.value[selectedDate.value]) return
  const firstAvailable = monthGrid.value.find(c => c.inMonth && c.hasSlots)
  if (firstAvailable) selectedDate.value = firstAvailable.iso
}, { immediate: true })

function pickDate(cell: MonthCell) {
  if (!cell.inMonth || !cell.hasSlots || cell.isPast) return
  selectedDate.value = cell.iso
}

function prevMonth() {
  currentMonth.value = new Date(currentMonth.value.getFullYear(), currentMonth.value.getMonth() - 1, 1)
}
function nextMonth() {
  currentMonth.value = new Date(currentMonth.value.getFullYear(), currentMonth.value.getMonth() + 1, 1)
}

const canGoPrev = computed(() => {
  // Pas de retour avant le mois courant
  const today = new Date()
  return currentMonth.value > new Date(today.getFullYear(), today.getMonth(), 1)
})

const slotsForSelectedDate = computed(() => {
  if (!selectedDate.value) return []
  return slotsByDate.value[selectedDate.value] || []
})

// ── Formulaire (step details) ──────────────────────────────────────────

const formName = ref('')
const formEmail = ref('')
const formTutorName = ref('')
const formTutorEmail = ref('')

watch(() => props.info, (info) => {
  if (info?.attendeeName) formName.value = info.attendeeName
  if (info?.attendeeEmail) formEmail.value = info.attendeeEmail
}, { immediate: true })

const captchaEnabled = computed(() => !!props.captchaSiteKey)
const captchaRef = ref<HTMLDivElement | null>(null)
const captchaToken = ref('')
const captchaError = ref('')
let captchaWidgetId: string | undefined

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id?: string) => void
  remove: (id?: string) => void
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (document.querySelector('script[data-cf-turnstile]')) {
    return new Promise((resolve) => {
      const tick = () => (window.turnstile ? resolve() : setTimeout(tick, 50))
      tick()
    })
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.defer = true
    s.dataset.cfTurnstile = '1'
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('turnstile_load_failed'))
    document.head.appendChild(s)
  })
}

async function mountCaptcha() {
  if (!captchaEnabled.value || !captchaRef.value) return
  try { await loadTurnstileScript() } catch { captchaError.value = 'Vérification anti-spam indisponible.'; return }
  if (!window.turnstile || !captchaRef.value) return
  if (captchaWidgetId) {
    try { window.turnstile.remove(captchaWidgetId) } catch { /* ignore */ }
    captchaWidgetId = undefined
  }
  captchaWidgetId = window.turnstile.render(captchaRef.value, {
    sitekey: props.captchaSiteKey,
    callback: (token: string) => { captchaToken.value = token; captchaError.value = '' },
    'error-callback': () => { captchaToken.value = ''; captchaError.value = 'Vérification échouée, recommencez.' },
    'expired-callback': () => { captchaToken.value = '' },
    theme: 'auto',
  })
}

watch(() => props.step, async (s) => {
  if (s === 'details' && captchaEnabled.value) {
    captchaToken.value = ''; captchaError.value = ''
    await nextTick()
    mountCaptcha()
  }
})

onBeforeUnmount(() => {
  if (captchaWidgetId && window.turnstile) {
    try { window.turnstile.remove(captchaWidgetId) } catch { /* ignore */ }
  }
})

const requireTutor = computed(() => !!props.info?.withTutor)

const canSubmit = computed(() => {
  if (!formName.value.trim() || !formEmail.value.trim()) return false
  if (requireTutor.value && (!formTutorName.value.trim() || !formTutorEmail.value.trim())) return false
  if (captchaEnabled.value && !captchaToken.value) return false
  return true
})

function onSubmit() {
  if (!canSubmit.value) {
    if (captchaEnabled.value && !captchaToken.value) {
      captchaError.value = 'Cochez la vérification anti-spam.'
    }
    return
  }
  emit('submit-details', {
    attendeeName: formName.value.trim(),
    attendeeEmail: formEmail.value.trim(),
    tutorName: requireTutor.value ? formTutorName.value.trim() : undefined,
    tutorEmail: requireTutor.value ? formTutorEmail.value.trim() : undefined,
    captchaToken: captchaToken.value || undefined,
  })
}

// Reset captcha si l'erreur backend revient (token consomme une fois)
watch(() => props.error, (err) => {
  if (err && captchaWidgetId && window.turnstile) {
    try { window.turnstile.reset(captchaWidgetId) } catch { /* ignore */ }
    captchaToken.value = ''
  }
})

// ── Helpers d'affichage (logiques pures extraites dans utils/bookingHelpers.ts) ──

const userTimezone = computed(() => detectUserTimezone())
const errorTitle = computed(() => bookingErrorTitle(props.errorCode))
const dayInitials = DAY_INITIALS_FR
</script>

<template>
  <div class="bf" :style="info ? { '--accent': info.color } : {}">

    <!-- Etat erreur -->
    <div v-if="error && !info" class="bf-error" role="alert" aria-live="assertive">
      <AlertCircle :size="32" aria-hidden="true" />
      <h1>{{ errorTitle }}</h1>
      <p>{{ error }}</p>
      <p v-if="errorCode === 'closed'" class="bf-error-hint">
        Si vous attendiez une réponse de cet enseignant, contactez-le directement.
      </p>
    </div>

    <!-- Loading initial -->
    <div v-else-if="loading && !info" class="bf-loading" role="status" aria-live="polite">
      <Loader2 :size="20" class="spin" aria-hidden="true" />
      <span>Chargement...</span>
    </div>

    <!-- Confirmation pleine largeur -->
    <div v-else-if="step === 'confirmation' && result && info" class="bf-confirmation" role="status" aria-live="polite">
      <div class="bf-success-icon" aria-hidden="true"><Check :size="36" /></div>
      <h1 class="bf-conf-title">Confirmé</h1>
      <p class="bf-conf-subtitle">{{ info.title }}</p>

      <div class="bf-conf-card">
        <div class="bf-conf-row">
          <Calendar :size="18" />
          <div>
            <div class="bf-conf-date">{{ fmtDateLong(result.startDatetime) }}</div>
            <div class="bf-conf-time">
              {{ fmtTime(result.startDatetime) }} – {{ fmtTime(result.endDatetime) }}
              <span class="bf-conf-tz">({{ userTimezone }})</span>
            </div>
          </div>
        </div>
        <div class="bf-conf-row">
          <User :size="18" />
          <span>{{ info.hostName }}</span>
        </div>
        <div v-if="result.joinUrl" class="bf-conf-row">
          <Video :size="18" />
          <a :href="result.joinUrl" target="_blank" rel="noopener" class="bf-conf-link">
            {{ result.joinUrl }}
          </a>
        </div>
      </div>

      <div class="bf-conf-actions">
        <a v-if="result.joinUrl" :href="result.joinUrl" target="_blank" rel="noopener" class="bf-btn bf-btn-primary">
          <Video :size="16" /> Rejoindre la visio
        </a>
        <a v-if="icsUrl" :href="icsUrl" class="bf-btn bf-btn-secondary">
          <Download :size="16" /> Ajouter au calendrier
        </a>
      </div>

      <p class="bf-conf-info">
        Une invitation calendrier a été envoyée
        <span v-if="info.withTutor">à vous, à votre tuteur entreprise et à l'enseignant.</span>
        <span v-else>par e-mail.</span>
      </p>
    </div>

    <!-- Layout 2 colonnes : selection (calendar) ou details -->
    <div v-else-if="info" class="bf-grid">

      <!-- Colonne gauche : recap permanent -->
      <aside class="bf-side">
        <div class="bf-host">{{ info.hostName }}</div>
        <h1 class="bf-title">{{ info.title }}</h1>
        <p v-if="info.description" class="bf-desc">{{ info.description }}</p>

        <div class="bf-meta">
          <div class="bf-meta-row">
            <Clock :size="15" />
            <span>{{ info.durationMinutes }} min</span>
          </div>
          <div class="bf-meta-row">
            <Video :size="15" />
            <span>Visioconférence</span>
          </div>
          <div class="bf-meta-row">
            <Globe :size="15" />
            <span>{{ userTimezone }}</span>
          </div>
        </div>

        <!-- Recap RDV en mode details -->
        <div v-if="step === 'details' && selectedSlot" class="bf-side-summary">
          <button type="button" class="bf-back" @click="emit('back-to-calendar')">
            <ArrowLeft :size="14" aria-hidden="true" /> Modifier le RDV
          </button>
          <div class="bf-summary-card">
            <div class="bf-summary-date">
              <Calendar :size="14" />
              {{ fmtDateLong(selectedSlot.start) }}
            </div>
            <div class="bf-summary-time">
              <Clock :size="14" />
              {{ fmtTime(selectedSlot.start) }} – {{ fmtTime(selectedSlot.end) }}
            </div>
          </div>
        </div>
      </aside>

      <!-- Colonne droite : selection slot ou formulaire -->
      <main class="bf-main">

        <!-- Step calendar -->
        <div v-if="step === 'calendar'" class="bf-pick">
          <h2 class="bf-pick-title">Choisissez un horaire</h2>

          <div class="bf-pick-body">
            <!-- Calendrier mensuel -->
            <div class="bf-month">
              <div class="bf-month-nav">
                <button type="button" class="bf-icon-btn" :disabled="!canGoPrev" aria-label="Mois précédent" @click="prevMonth">
                  <ChevronLeft :size="16" aria-hidden="true" />
                </button>
                <span class="bf-month-label" aria-live="polite">{{ monthLabel }}</span>
                <button type="button" class="bf-icon-btn" aria-label="Mois suivant" @click="nextMonth">
                  <ChevronRight :size="16" aria-hidden="true" />
                </button>
              </div>
              <div class="bf-month-weekdays" aria-hidden="true">
                <span v-for="(d, i) in dayInitials" :key="i">{{ d }}</span>
              </div>
              <div class="bf-month-grid" role="grid">
                <button
                  v-for="cell in monthGrid"
                  :key="cell.iso"
                  type="button"
                  class="bf-day"
                  :class="{
                    'bf-day-out': !cell.inMonth,
                    'bf-day-past': cell.isPast,
                    'bf-day-available': cell.inMonth && cell.hasSlots && !cell.isPast,
                    'bf-day-today': cell.isToday,
                    'bf-day-selected': cell.iso === selectedDate,
                  }"
                  :disabled="!cell.inMonth || cell.isPast || !cell.hasSlots"
                  :aria-label="cell.inMonth ? fmtDateLong(cell.iso + 'T00:00:00') + (cell.hasSlots ? ' (créneaux disponibles)' : '') : undefined"
                  :aria-pressed="cell.iso === selectedDate"
                  @click="pickDate(cell)"
                >
                  {{ cell.day }}
                </button>
              </div>
            </div>

            <!-- Slots du jour selectionne -->
            <div class="bf-times">
              <div class="bf-times-header" aria-live="polite">
                <span v-if="selectedDate">{{ fmtDateLong(selectedDate + 'T00:00:00') }}</span>
                <span v-else class="bf-times-empty">Sélectionnez une date</span>
              </div>
              <div class="bf-times-list" role="list">
                <button
                  v-for="s in slotsForSelectedDate"
                  :key="s.start"
                  type="button"
                  class="bf-time-btn"
                  role="listitem"
                  :aria-label="`Réserver ${s.time}`"
                  @click="emit('select-slot', s)"
                >
                  {{ s.time }}
                </button>
                <p v-if="selectedDate && !slotsForSelectedDate.length" class="bf-times-empty">
                  Aucun créneau ce jour-là.
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Step details -->
        <div v-else-if="step === 'details' && selectedSlot" class="bf-form-wrap">
          <h2 class="bf-pick-title">Vos coordonnées</h2>

          <form class="bf-form" novalidate @submit.prevent="onSubmit">
            <div class="bf-field">
              <label for="bf-name">Nom complet *</label>
              <input
                id="bf-name"
                v-model="formName"
                autocomplete="name"
                :readonly="attendeeIdentified"
                :class="{ 'bf-input-readonly': attendeeIdentified }"
                placeholder="Prénom Nom"
                maxlength="200"
                required
                aria-required="true"
              />
            </div>
            <div class="bf-field">
              <label for="bf-email">E-mail *</label>
              <input
                id="bf-email"
                v-model="formEmail"
                type="email"
                autocomplete="email"
                :readonly="attendeeIdentified"
                :class="{ 'bf-input-readonly': attendeeIdentified }"
                placeholder="prenom.nom@exemple.fr"
                required
                aria-required="true"
              />
            </div>

            <template v-if="requireTutor">
              <div class="bf-section-divider"><span>Tuteur entreprise</span></div>
              <div class="bf-field">
                <label for="bf-tutor-name">Nom du tuteur *</label>
                <input
                  id="bf-tutor-name"
                  v-model="formTutorName"
                  placeholder="Prénom Nom"
                  maxlength="200"
                  required
                  aria-required="true"
                />
              </div>
              <div class="bf-field">
                <label for="bf-tutor-email">E-mail du tuteur *</label>
                <input
                  id="bf-tutor-email"
                  v-model="formTutorEmail"
                  type="email"
                  placeholder="prenom.nom@entreprise.fr"
                  required
                  aria-required="true"
                />
              </div>
            </template>

            <div v-if="captchaEnabled" class="bf-captcha">
              <div ref="captchaRef" />
              <p v-if="captchaError" class="bf-error-text" role="alert" aria-live="polite">{{ captchaError }}</p>
            </div>

            <p v-if="error" class="bf-error-text" role="alert" aria-live="polite">{{ error }}</p>

            <button
              class="bf-btn bf-btn-primary bf-submit"
              type="submit"
              :disabled="submitting || !canSubmit"
              :aria-busy="submitting || undefined"
            >
              <Check :size="16" aria-hidden="true" />
              {{ submitting ? 'Confirmation...' : 'Confirmer le rendez-vous' }}
            </button>
          </form>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
/* ── Tokens : alignes sur la landing Cursus ─────────────────────────────
   Refonte v2.319 : background lavande, accent indigo #6366F1 (au lieu de
   l'ancien bleu generique #3b82f6), accent secondaire emerald #059669,
   radius genereux 12/24px, shadow doux teint indigo. */
.bf {
  --accent: #6366F1;
  --accent-hover: #4F46E5;
  --accent-soft: rgba(99, 102, 241, 0.08);
  --accent-strong: rgba(99, 102, 241, 0.18);
  --emerald: #059669;
  --bf-bg: #FFFFFF;
  --bf-bg-elevated: #FFFFFF;
  --bf-bg-subtle: rgba(245, 243, 255, 0.6);
  --bf-text: #1E1B4B;
  --bf-text-muted: #64748B;
  --bf-text-faint: #94A3B8;
  --bf-border: #E0E7FF;
  --bf-border-strong: #C7D2FE;
  --bf-radius-sm: 10px;
  --bf-radius: 14px;
  --bf-radius-lg: 24px;
  --bf-shadow: 0 2px 8px rgba(99, 102, 241, 0.08), 0 16px 48px rgba(99, 102, 241, 0.12);
  --bf-font: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', Roboto, sans-serif;
  --bf-ease: cubic-bezier(0.22, 1, 0.36, 1);

  width: 100%;
  max-width: 960px;
  background: var(--bf-bg);
  border: 1px solid var(--bf-border);
  border-radius: var(--bf-radius-lg);
  box-shadow: var(--bf-shadow);
  overflow: hidden;
  font-family: var(--bf-font);
  color: var(--bf-text);
  /* Cascade d'entree subtile (alignee bento-card landing) */
  animation: bfFadeIn 520ms var(--bf-ease) both;
}

@keyframes bfFadeIn {
  from { opacity: 0; transform: translateY(12px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .bf { animation: none; }
}

@media (prefers-color-scheme: dark) {
  .bf {
    --accent: #818CF8;
    --accent-hover: #A5B4FC;
    --accent-soft: rgba(129, 140, 248, 0.10);
    --accent-strong: rgba(129, 140, 248, 0.22);
    --emerald: #34D399;
    --bf-bg: #1A1733;
    --bf-bg-elevated: #221E3F;
    --bf-bg-subtle: rgba(15, 13, 26, 0.5);
    --bf-text: #F1F0FF;
    --bf-text-muted: #94A3B8;
    --bf-text-faint: #64748B;
    --bf-border: rgba(129, 140, 248, 0.15);
    --bf-border-strong: rgba(129, 140, 248, 0.30);
    --bf-shadow: 0 2px 8px rgba(0, 0, 0, 0.30), 0 16px 48px rgba(0, 0, 0, 0.45);
  }
}

/* ── Etats vides ──────────────────────────────────────────────────────── */

.bf-error, .bf-loading {
  padding: 64px 32px;
  text-align: center;
  color: var(--bf-text-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.bf-error h1 { margin: 4px 0 0; font-size: 18px; color: var(--bf-text); font-weight: 700; }
.bf-error p { margin: 0; font-size: 14px; max-width: 380px; line-height: 1.5; }
.bf-error-hint { font-size: 12px; color: var(--bf-text-faint); margin-top: 8px !important; }
.bf-loading { font-size: 13px; flex-direction: row; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Layout 2 colonnes ────────────────────────────────────────────────── */

.bf-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  min-height: 540px;
}
@media (max-width: 720px) {
  .bf-grid { grid-template-columns: 1fr; }
}

/* ── Side (gauche) ────────────────────────────────────────────────────── */

.bf-side {
  padding: 36px 32px;
  border-right: 1px solid var(--bf-border);
  background:
    radial-gradient(ellipse at top right, var(--accent-soft), transparent 70%),
    var(--bf-bg-subtle);
  display: flex;
  flex-direction: column;
  gap: 18px;
}
@media (max-width: 720px) {
  .bf-side { border-right: 0; border-bottom: 1px solid var(--bf-border); padding: 28px 24px; }
}

/* eyebrow style landing : uppercase, indigo, weight 700 */
.bf-host {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
}

.bf-title {
  font-size: 26px;
  font-weight: 800;
  margin: 0;
  line-height: 1.2;
  letter-spacing: -0.025em;
  color: var(--bf-text);
}

.bf-desc {
  font-size: 14px;
  color: var(--bf-text-muted);
  margin: 0;
  line-height: 1.6;
  white-space: pre-line;
}

.bf-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 8px;
  margin-top: auto;
}
.bf-meta-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--bf-text-muted);
  font-weight: 500;
}
.bf-meta-row svg { color: var(--accent); flex-shrink: 0; }

.bf-side-summary {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid var(--bf-border);
}
.bf-back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--accent);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  margin-bottom: 12px;
  font-family: inherit;
  font-weight: 600;
  transition: color 0.15s var(--bf-ease);
}
.bf-back:hover { color: var(--accent-hover); text-decoration: underline; }

.bf-summary-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  background: var(--bf-bg-elevated);
  border: 1px solid var(--bf-border);
  border-radius: var(--bf-radius);
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.06);
}
.bf-summary-date, .bf-summary-time {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--bf-text);
}
.bf-summary-date { font-weight: 700; }
.bf-summary-date svg { color: var(--accent); }
.bf-summary-time { color: var(--bf-text-muted); }
.bf-summary-time svg { color: var(--bf-text-faint); }

/* ── Main (droite) ────────────────────────────────────────────────────── */

.bf-main {
  padding: 32px 28px;
  display: flex;
  flex-direction: column;
}
@media (max-width: 720px) {
  .bf-main { padding: 24px; }
}

.bf-pick-title {
  font-size: 17px;
  font-weight: 800;
  margin: 0 0 20px;
  color: var(--bf-text);
  letter-spacing: -0.015em;
}

.bf-pick-body {
  display: grid;
  grid-template-columns: 1fr 220px;
  gap: 28px;
  flex: 1;
  min-height: 0;
}
@media (max-width: 880px) {
  .bf-pick-body { grid-template-columns: 1fr; gap: 20px; }
}

/* ── Calendrier mensuel ───────────────────────────────────────────────── */

.bf-month { display: flex; flex-direction: column; gap: 12px; }

.bf-month-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.bf-month-label {
  flex: 1;
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  text-transform: capitalize;
  color: var(--bf-text);
}

.bf-icon-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--bf-radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--bf-text-muted);
  cursor: pointer;
  transition: all 0.15s;
}
.bf-icon-btn:hover:not(:disabled) {
  background: var(--bf-bg-subtle);
  color: var(--bf-text);
}
.bf-icon-btn:disabled { opacity: 0.3; cursor: not-allowed; }

.bf-month-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  padding-bottom: 4px;
}
.bf-month-weekdays span {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--bf-text-faint);
  letter-spacing: 0.05em;
}

.bf-month-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.bf-day {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: var(--bf-text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.18s var(--bf-ease),
              background 0.18s var(--bf-ease),
              box-shadow 0.18s var(--bf-ease),
              color 0.18s var(--bf-ease);
  font-family: inherit;
  min-height: 38px;
}
.bf-day:disabled { cursor: not-allowed; }
.bf-day-out { color: transparent; pointer-events: none; }
.bf-day-past, .bf-day:disabled:not(.bf-day-out) { color: var(--bf-text-faint); cursor: not-allowed; }
.bf-day-available {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 700;
}
.bf-day-available:hover {
  background: var(--accent-strong);
  transform: scale(1.06);
}
.bf-day-today { outline: 1.5px solid var(--accent); outline-offset: -2px; }
.bf-day-selected.bf-day-available {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 4px 16px rgba(99, 102, 241, 0.35);
}
.bf-day-selected.bf-day-available:hover {
  background: var(--accent-hover);
  transform: scale(1.06);
}

/* ── Slots verticaux ──────────────────────────────────────────────────── */

.bf-times {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.bf-times-header {
  font-size: 13px;
  font-weight: 600;
  color: var(--bf-text);
  padding-bottom: 8px;
  border-bottom: 1px solid var(--bf-border);
}
.bf-times-header::first-letter { text-transform: uppercase; }
.bf-times-empty { color: var(--bf-text-faint); font-style: italic; font-weight: 400; }
.bf-times-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  max-height: 360px;
  padding-right: 4px;
}
.bf-times-list::-webkit-scrollbar { width: 6px; }
.bf-times-list::-webkit-scrollbar-thumb { background: var(--bf-border); border-radius: 3px; }

.bf-time-btn {
  width: 100%;
  padding: 13px 16px;
  border: 1.5px solid var(--bf-border);
  border-radius: var(--bf-radius);
  background: var(--bf-bg);
  color: var(--accent);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.18s var(--bf-ease),
              border-color 0.18s var(--bf-ease),
              background 0.18s var(--bf-ease),
              box-shadow 0.18s var(--bf-ease);
  font-family: inherit;
  text-align: center;
  letter-spacing: -0.01em;
}
.bf-time-btn:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.18);
}
.bf-time-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--accent-strong);
}

/* ── Form ─────────────────────────────────────────────────────────────── */

.bf-form-wrap { max-width: 480px; }

.bf-form { display: flex; flex-direction: column; gap: 14px; }

.bf-field { display: flex; flex-direction: column; gap: 6px; }
.bf-field label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bf-text);
}
.bf-field input {
  padding: 12px 16px;
  border: 1.5px solid var(--bf-border);
  border-radius: var(--bf-radius);
  font-size: 14px;
  color: var(--bf-text);
  background: var(--bf-bg);
  outline: none;
  transition: border-color 0.15s var(--bf-ease), box-shadow 0.15s var(--bf-ease);
  font-family: inherit;
}
.bf-field input::placeholder { color: var(--bf-text-faint); }
.bf-field input:hover:not(:focus):not([readonly]) { border-color: var(--bf-border-strong); }
.bf-field input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 4px var(--accent-strong);
}
.bf-input-readonly {
  background: var(--bf-bg-subtle) !important;
  color: var(--bf-text-muted) !important;
  cursor: not-allowed;
}

.bf-section-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 8px 0 0;
  color: var(--bf-text-faint);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.bf-section-divider::before, .bf-section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--bf-border);
}

.bf-captcha {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-height: 70px;
  padding-top: 4px;
}

.bf-error-text {
  font-size: 12px;
  color: #ef4444;
  margin: 0;
}

.bf-submit { margin-top: 4px; }

/* ── Boutons (style landing : padding genereux, radius 14, hover lift) ── */

.bf-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 28px;
  border-radius: var(--bf-radius);
  border: 1.5px solid transparent;
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  font-family: inherit;
  letter-spacing: -0.01em;
  transition: transform 0.18s var(--bf-ease), box-shadow 0.18s var(--bf-ease), background 0.18s var(--bf-ease);
}
.bf-btn-primary {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.30);
}
.bf-btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.40);
}
.bf-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; }
.bf-btn-secondary {
  background: var(--bf-bg);
  color: var(--bf-text);
  border-color: var(--bf-border-strong);
}
.bf-btn-secondary:hover {
  background: var(--bf-bg-subtle);
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.10);
}
.bf-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 4px var(--accent-strong);
}
.bf-submit { width: 100%; padding: 16px 28px; font-size: 16px; }

/* ── Confirmation ──────────────────────────────────────────────────────
   Hero center, grand check accent emerald avec glow, recap card en
   bg-subtle, actions row, info finale discrete. */

.bf-confirmation {
  padding: 64px 36px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 540px;
  margin: 0 auto;
}
.bf-success-icon {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: var(--emerald);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  box-shadow: 0 0 0 8px rgba(5, 150, 105, 0.12),
              0 12px 40px rgba(5, 150, 105, 0.30);
  animation: bfPopIn 480ms var(--bf-ease) both;
}
@keyframes bfPopIn {
  from { opacity: 0; transform: scale(0.7); }
  to   { opacity: 1; transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .bf-success-icon { animation: none; }
}

.bf-conf-title {
  margin: 0 0 6px;
  font-size: 28px;
  font-weight: 800;
  color: var(--bf-text);
  letter-spacing: -0.025em;
}
.bf-conf-subtitle { margin: 0 0 28px; font-size: 15px; color: var(--bf-text-muted); }

.bf-conf-card {
  width: 100%;
  background: var(--bf-bg-subtle);
  border: 1px solid var(--bf-border);
  border-radius: var(--bf-radius-lg);
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 24px;
  text-align: left;
  box-shadow: 0 4px 16px rgba(99, 102, 241, 0.06);
}
.bf-conf-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  font-size: 14px;
  color: var(--bf-text);
}
.bf-conf-row svg { color: var(--accent); flex-shrink: 0; margin-top: 2px; }
.bf-conf-date { font-weight: 700; }
.bf-conf-date::first-letter { text-transform: uppercase; }
.bf-conf-time { font-size: 13px; color: var(--bf-text-muted); margin-top: 2px; }
.bf-conf-tz { color: var(--bf-text-faint); }
.bf-conf-link {
  color: var(--accent);
  text-decoration: none;
  word-break: break-all;
  font-weight: 600;
}
.bf-conf-link:hover { color: var(--accent-hover); text-decoration: underline; }

.bf-conf-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 20px;
}

.bf-conf-info {
  font-size: 12px;
  color: var(--bf-text-faint);
  margin: 0;
  max-width: 380px;
  line-height: 1.5;
}
</style>
