/**
 * BookingCalendarView.vue
 * Grille semaine des rendez-vous pour le dashboard enseignant.
 * Affiche les blocs colores par type d'evenement avec navigation semaine.
 */
<script setup lang="ts">
import { ref, computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { bookingHasRealTutor } from '@/utils/bookingHelpers'
import { localIsoDate } from '@/utils/date'
import type { Booking, EventType } from '@/composables/useBooking'

const props = defineProps<{
  bookings: Booking[]
  eventTypes: EventType[]
}>()

const emit = defineEmits<{
  (e: 'slot-click', payload: { date: string; startTime: string }): void
  (e: 'booking-click', booking: Booking): void
}>()

// ── Click-to-create (style Outlook) ─────────────────────────────────────
//
// L'utilisateur clique dans une zone vide de la grille -> on calcule
// la date + l'heure depuis la position relative du clic et on emet
// `slot-click`. Le parent ouvre la modale CreateBookingModal pre-remplie.
//
// On snap au quart d'heure (15 min) par defaut, qui est le pas le plus
// commun pour les rendez-vous en visite tripartite.
const SNAP_MINUTES = 15
// Grille 8h–18h : 10 heures de plage. Avant 8h-21h (13h) qui ecrasait
// les blocs courts. Cf demande pilote : "creneaux un peu plus grands".
const HOUR_RANGE = 10
const HOUR_START = 8

function onDayBodyClick(e: MouseEvent, day: { iso: string }) {
  // Si l'utilisateur clique sur un booking block (qui stopPropagation)
  // on ne devrait pas arriver ici. Defensive : on filtre quand meme.
  const target = e.target as HTMLElement | null
  if (target?.closest('.bcv-block')) return

  const body = e.currentTarget as HTMLElement
  const rect = body.getBoundingClientRect()
  if (rect.height <= 0) return
  const offsetY = e.clientY - rect.top
  const ratio = Math.max(0, Math.min(1, offsetY / rect.height))
  const totalMinutes = ratio * HOUR_RANGE * 60
  // Snap au 15 min
  const snapped = Math.round(totalMinutes / SNAP_MINUTES) * SNAP_MINUTES
  const h = HOUR_START + Math.floor(snapped / 60)
  const m = snapped % 60
  // Borne haute : ne pas creer un creneau qui demarre apres la derniere heure visible
  if (h >= HOUR_START + HOUR_RANGE) return
  const hh = String(h).padStart(2, '0')
  const mm = String(m).padStart(2, '0')
  emit('slot-click', { date: day.iso, startTime: `${hh}:${mm}` })
}

const weekOffset = ref(0)

const weekStart = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay() + 1 + weekOffset.value * 7)
  d.setHours(0, 0, 0, 0)
  return d
})

const days = computed(() => {
  const result: { date: Date; label: string; iso: string }[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart.value)
    d.setDate(weekStart.value.getDate() + i)
    result.push({
      date: d,
      label: d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
      iso: localIsoDate(d),
    })
  }
  return result
})

const weekLabel = computed(() => {
  const start = days.value[0]?.date
  const end = days.value[6]?.date
  if (!start || !end) return ''
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  return `${start.toLocaleDateString('fr-FR', opts)} – ${end.toLocaleDateString('fr-FR', opts)}`
})

const isThisWeek = computed(() => weekOffset.value === 0)

// Heures affichees (8h, 9h, ..., 18h = 11 lignes pour 10h de plage).
const hours = Array.from({ length: HOUR_RANGE + 1 }, (_, i) => i + HOUR_START)

// Map bookings to day columns
const bookingsByDay = computed(() => {
  const map: Record<string, Booking[]> = {}
  for (const d of days.value) map[d.iso] = []
  for (const bk of props.bookings) {
    if (bk.date && map[bk.date]) {
      map[bk.date].push(bk)
    }
  }
  return map
})

// Color for a booking based on its event type
function bookingColor(bk: Booking): string {
  const et = props.eventTypes.find(e => e.title === bk.event_type_title)
  return et?.color || '#1D5FD1'
}

/**
 * Position d'un bloc dans la colonne jour. Hauteur strictement
 * proportionnelle a la duree (en % de la grille HOUR_RANGE). Pas de
 * min-height artificiel : un RDV de 30 min fait visuellement la moitie
 * d'un de 60. Le minimum visuel pour la cliquabilite est gere par le
 * hit-area du bloc (padding) + cursor pointer, pas par un height force.
 */
function blockStyle(bk: Booking): Record<string, string> {
  const [sh, sm] = (bk.start_time || '09:00').split(':').map(Number)
  const [eh, em] = (bk.end_time || '10:00').split(':').map(Number)
  const startMin = sh * 60 + sm - HOUR_START * 60
  const endMin = eh * 60 + em - HOUR_START * 60
  const totalMin = HOUR_RANGE * 60
  const top = Math.max(0, (startMin / totalMin) * 100)
  const height = Math.max(0.5, ((endMin - startMin) / totalMin) * 100)
  return {
    top: `${top}%`,
    height: `${height}%`,
    background: bookingColor(bk),
  }
}

/** Sous 45 min, le bloc est trop bas pour deux lignes : heure et nom sur une seule. */
function isShort(bk: Booking): boolean {
  const [sh, sm] = (bk.start_time || '09:00').split(':').map(Number)
  const [eh, em] = (bk.end_time || '10:00').split(':').map(Number)
  return (eh * 60 + em) - (sh * 60 + sm) < 45
}

// Current time indicator position
const nowPosition = computed(() => {
  if (!isThisWeek.value) return null
  const now = new Date()
  const min = now.getHours() * 60 + now.getMinutes() - HOUR_START * 60
  const totalMin = HOUR_RANGE * 60
  if (min < 0 || min > totalMin) return null
  return (min / totalMin) * 100
})

const todayIso = localIsoDate()
</script>

<template>
  <div class="bcv">
    <!-- Week nav -->
    <div class="bcv-nav">
      <button class="bcv-nav-btn" aria-label="Semaine précédente" @click="weekOffset--">
        <ChevronLeft :size="14" />
      </button>
      <span class="bcv-week-label">{{ weekLabel }}</span>
      <button class="bcv-nav-btn" aria-label="Semaine suivante" @click="weekOffset++">
        <ChevronRight :size="14" />
      </button>
      <button v-if="!isThisWeek" class="bcv-today-btn" @click="weekOffset = 0">Aujourd'hui</button>
    </div>

    <!-- Grid -->
    <div class="bcv-grid">
      <!-- Hour labels -->
      <div class="bcv-hours">
        <div v-for="h in hours" :key="h" class="bcv-hour">{{ String(h).padStart(2, '0') }}h</div>
      </div>

      <!-- Day columns -->
      <div
        v-for="d in days" :key="d.iso"
        class="bcv-day"
        :class="{ 'bcv-day--today': d.iso === todayIso }"
      >
        <div class="bcv-day-header">{{ d.label }}</div>
        <div
          class="bcv-day-body"
          role="button"
          tabindex="0"
          :title="`Cliquer pour créer un RDV — ${d.label}`"
          @click="onDayBodyClick($event, d)"
        >
          <!-- Lignes horaires : alignees sur HOUR_START + HOUR_RANGE. -->
          <div v-for="h in hours" :key="h" class="bcv-hour-line" :style="{ top: `${((h - HOUR_START) / HOUR_RANGE) * 100}%` }" />

          <!-- Now indicator -->
          <div v-if="nowPosition !== null && d.iso === todayIso" class="bcv-now" :style="{ top: `${nowPosition}%` }" />

          <!-- Booking blocks. Click ouvre le modal detail. stop pour ne pas
               trigger le slot-click du day-body parent. role="button" pour
               keyboard a11y (Enter/Space). -->
          <div
            v-for="bk in bookingsByDay[d.iso] || []"
            :key="bk.id"
            class="bcv-block"
            :class="{ 'bcv-block--short': isShort(bk) }"
            role="button"
            tabindex="0"
            :style="blockStyle(bk)"
            :title="`${(bk.start_time || '').slice(0, 5)}–${(bk.end_time || '').slice(0, 5)} · ${bk.event_type_title || 'RDV'}${bk.student_name ? ' · ' + bk.student_name : ''}${bookingHasRealTutor(bk) ? ' (+ ' + bk.tutor_name + ')' : ''}`"
            :aria-label="`${bk.event_type_title || 'Rendez-vous'} le ${bk.date} de ${(bk.start_time || '').slice(0, 5)} à ${(bk.end_time || '').slice(0, 5)}`"
            @click.stop="emit('booking-click', bk)"
            @keydown.enter.prevent="emit('booking-click', bk)"
            @keydown.space.prevent="emit('booking-click', bk)"
          >
            <span class="bcv-block-time">{{ (bk.start_time || '').slice(0, 5) }}</span>
            <span class="bcv-block-name">{{ bk.student_name || (bookingHasRealTutor(bk) ? bk.tutor_name : '') || '' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bcv { display: flex; flex-direction: column; gap: 8px; }

.bcv-nav { display: flex; align-items: center; gap: 8px; }
.bcv-nav-btn {
  display: flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: var(--radius-sm); border: none;
  background: var(--bg-main); color: var(--text-muted); cursor: pointer;
  transition: all 0.12s;
}
.bcv-nav-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.bcv-week-label { font-size: 13px; font-weight: 600; color: var(--text-primary); min-width: 140px; text-align: center; font-variant-numeric: tabular-nums; }
.bcv-today-btn {
  font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: var(--radius-sm);
  background: var(--accent); color: #fff; border: none; cursor: pointer; margin-left: auto;
}

/* min-height augmentee (380 -> 600) suite au feedback pilote :
   creneaux plus lisibles + plus de marge pour cliquer dans les zones vides. */
.bcv-grid { display: flex; gap: 0; overflow: hidden; border-radius: var(--radius-sm); border: 1px solid var(--border); min-height: 600px; overflow-x: auto; }

.bcv-hours {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 48px;
  flex-shrink: 0;
  padding-top: 36px; /* offset for day header (plus haut maintenant) */
  padding-bottom: 0;
}
.bcv-hour {
  font-size: 11px; color: var(--text-muted); text-align: right; padding-right: 6px;
  display: flex; align-items: flex-start; justify-content: flex-end;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.bcv-day { flex: 1; min-width: 0; border-left: 1px solid var(--border); display: flex; flex-direction: column; }
.bcv-day--today { background: rgba(var(--accent-rgb), 0.05); }
.bcv-day-header {
  font-size: 12px; font-weight: 600; text-align: center; padding: 9px 2px;
  color: var(--text-secondary); border-bottom: 1px solid var(--border);
  text-transform: capitalize;
}
.bcv-day--today .bcv-day-header { color: var(--accent); font-weight: 700; }
.bcv-day-body {
  position: relative; flex: 1; min-height: 460px;
  cursor: cell;  /* feedback Outlook-style : "tu peux cliquer pour creer" */
  transition: background var(--motion-fast) var(--ease-out);
}
.bcv-day-body:hover { background: color-mix(in srgb, var(--accent) 4%, transparent); }
.bcv-day-body:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.bcv-block { cursor: pointer; }

.bcv-hour-line {
  position: absolute; left: 0; right: 0; height: 0;
  border-top: 1px solid var(--border); opacity: 0.5;
}

.bcv-now {
  position: absolute; left: 0; right: 0; height: 2px;
  background: #ef4444; z-index: 2;
}
.bcv-now::before {
  content: ''; position: absolute; left: -3px; top: -3px;
  width: 8px; height: 8px; border-radius: 50%; background: #ef4444;
}

.bcv-block {
  position: absolute; left: 3px; right: 3px; border-radius: var(--radius-sm);
  padding: 4px 7px; overflow: hidden; z-index: 1;
  color: #fff; font-size: 11px; line-height: 1.3;
  cursor: pointer;
  transition: filter 0.12s var(--ease-out), box-shadow 0.12s var(--ease-out), transform 0.12s var(--ease-out);
  display: flex; flex-direction: column; gap: 1px;
  border: none;
  font-family: inherit;
  text-align: left;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.10);
}
.bcv-block--short { flex-direction: row; align-items: center; gap: 5px; padding: 0 7px; }
.bcv-block--short .bcv-block-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bcv-block:hover {
  filter: brightness(1.08);
  z-index: 2;
}
.bcv-block:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -3px;
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 40%, transparent);
  z-index: 2;
}
.bcv-block-time { font-weight: 700; font-size: 11px; font-variant-numeric: tabular-nums; opacity: 0.92; }
.bcv-block-name { font-weight: 600; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
