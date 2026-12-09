<script setup lang="ts">
/**
 * TabBookingMyBookings.vue — section "Mes RDV" de TabBooking.
 *
 * Toggle entre vue calendrier (BookingCalendarView) et vue liste.
 * Vue liste : carte par RDV avec date, heure, type, parties prenantes
 * et badge de statut.
 *
 * v2.303 : click sur une zone vide de la grille calendrier ouvre la
 * modale CreateBookingModal pre-remplie (date + heure de debut),
 * comportement style Outlook.
 */
import { ref } from 'vue'
import { Plus, LayoutList, CalendarDays, Calendar, Clock } from 'lucide-vue-next'
import BookingCalendarView from './BookingCalendarView.vue'
import CreateBookingModal from '@/components/booking/CreateBookingModal.vue'
import BookingDetailModal from '@/components/booking/BookingDetailModal.vue'
import { bookingHasRealTutor } from '@/utils/bookingHelpers'
import { type Booking, type BookingHandle } from '@/composables/useBooking'

interface BookingStudent { id: number; name?: string; email?: string; promo_id?: number; promo_name?: string }

const props = defineProps<{
  booking: BookingHandle
  /** Etudiants disponibles pour la creation de RDV (passes par TabBooking depuis BookingView). */
  allStudents?: BookingStudent[]
}>()

const bookingsView = ref<'list' | 'calendar'>('calendar')

// ── Creation directe ──────────────────────────────────────────────────────

const showCreateModal = ref(false)
const createPrefill = ref<{ date?: string; startTime?: string } | null>(null)

function openCreateBlank() {
  createPrefill.value = null
  showCreateModal.value = true
}

function onSlotClick(payload: { date: string; startTime: string }) {
  createPrefill.value = { date: payload.date, startTime: payload.startTime }
  showCreateModal.value = true
}

/** Couleur visuelle d'un RDV : prend la couleur de son event_type (cohérence
 *  avec la sidebar et la grille calendrier), retombe sur color-rex sinon. */
function bookingColor(bk: Booking): string {
  const et = props.booking.eventTypes.value.find(e => e.title === bk.event_type_title)
  return et?.color ?? 'var(--color-rex)'
}

// ── Modal detail ──────────────────────────────────────────────────────────

const showDetailModal = ref(false)
const detailBooking = ref<Booking | null>(null)

function openDetail(bk: Booking) {
  detailBooking.value = bk
  showDetailModal.value = true
}
</script>

<template>
  <div class="col col-bookings">
    <!-- Toolbar discret : compteur + toggle vue + CTA. Pas de titre repete
         (deja affiche par la tab "Mes rendez-vous" du parent). -->
    <div class="col-toolbar">
      <span
        v-if="booking.sortedBookings.value.length > 0"
        class="col-count"
        :title="`${booking.sortedBookings.value.length} RDV au total`"
      >
        {{ booking.sortedBookings.value.length }} RDV
      </span>
      <span v-else class="col-count col-count--empty">Aucun RDV</span>
      <div class="view-toggle" role="tablist" aria-label="Vue des RDV">
        <button
          type="button"
          class="view-btn"
          :class="{ active: bookingsView === 'calendar' }"
          aria-label="Vue calendrier"
          :aria-pressed="bookingsView === 'calendar'"
          role="tab"
          @click="bookingsView = 'calendar'"
        >
          <CalendarDays :size="12" />
        </button>
        <button
          type="button"
          class="view-btn"
          :class="{ active: bookingsView === 'list' }"
          aria-label="Vue liste"
          :aria-pressed="bookingsView === 'list'"
          role="tab"
          @click="bookingsView = 'list'"
        >
          <LayoutList :size="12" />
        </button>
      </div>
      <button type="button" class="add-btn" title="Créer un RDV pour un ou plusieurs étudiants" @click="openCreateBlank">
        <Plus :size="13" />
        <span>Nouveau RDV</span>
      </button>
    </div>

    <BookingCalendarView
      v-if="bookingsView === 'calendar'"
      :bookings="booking.sortedBookings.value"
      :event-types="booking.eventTypes.value"
      @slot-click="onSlotClick"
      @booking-click="openDetail"
    />

    <div v-else class="booking-list">
      <button
        v-for="bk in booking.sortedBookings.value"
        :key="bk.id"
        type="button"
        class="booking-card"
        :style="{ '--bk-accent': bookingColor(bk) }"
        :aria-label="`Détail du RDV ${bk.event_type_title || ''} le ${booking.formatDate(bk.date)} à ${booking.formatTime(bk.start_time)}`"
        @click="openDetail(bk)"
      >
        <div class="bk-date">
          <Calendar :size="11" aria-hidden="true" /> {{ booking.formatDate(bk.date) }}
        </div>
        <div class="bk-time">
          <Clock :size="11" aria-hidden="true" />
          {{ booking.formatTime(bk.start_time) }} – {{ booking.formatTime(bk.end_time) }}
        </div>
        <div v-if="bk.event_type_title" class="bk-type">{{ bk.event_type_title }}</div>
        <div class="bk-people">
          <span v-if="bk.student_name" class="bk-person">{{ bk.student_name }}</span>
          <span v-if="bookingHasRealTutor(bk)" class="bk-person">{{ bk.tutor_name }}</span>
        </div>
        <span class="bk-badge" :class="booking.statusClass(bk.status)">
          {{ booking.statusLabel(bk.status) }}
        </span>
      </button>
      <div v-if="booking.sortedBookings.value.length === 0" class="empty-state">
        <p>Aucun rendez-vous à venir.</p>
        <button type="button" class="empty-cta" @click="openCreateBlank">
          <Plus :size="13" />
          <span>Créer un RDV</span>
        </button>
      </div>
    </div>

    <!-- Modale de creation directe (style Outlook) -->
    <CreateBookingModal
      v-model="showCreateModal"
      :booking="booking"
      :students="props.allStudents ?? []"
      :prefill="createPrefill"
    />

    <!-- Modale detail (clic sur bloc calendrier ou carte liste) -->
    <BookingDetailModal
      v-model="showDetailModal"
      :booking="detailBooking"
      :booking-handle="booking"
    />
  </div>
</template>

<style scoped>
.col {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-width: 0;
}
.col-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding-bottom: var(--space-xs);
  border-bottom: 1px solid var(--border);
}
.col-count {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.col-count--empty { color: var(--text-muted); font-style: italic; font-weight: 500; }

.view-toggle { display: flex; gap: 2px; margin-left: auto; }

.add-btn {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 5px 10px;
  margin-left: 6px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: filter var(--motion-fast) var(--ease-out), transform .06s var(--ease-out);
  box-shadow: 0 1px 4px color-mix(in srgb, var(--accent) 30%, transparent);
}
.add-btn:hover { filter: brightness(1.08); }
.add-btn:active { transform: translateY(1px); }
.add-btn:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.view-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-xs);
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: all var(--motion-fast) var(--ease-out);
}
.view-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.view-btn.active { background: var(--accent); color: #fff; }
.view-btn:focus-visible { outline: none; box-shadow: var(--focus-ring); }

/* v2.273.7 — alignement style landing booking : cards en grid avec
   colonne date a gauche (rex teint), info au milieu, badge a droite. */
.booking-list { display: flex; flex-direction: column; gap: 8px; max-height: 440px; overflow-y: auto; padding-right: 2px; }
.booking-card {
  --bk-accent: var(--color-rex);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-left: 3px solid var(--bk-accent);
  border-radius: var(--radius);
  padding: 10px var(--space-md);
  display: grid;
  grid-template-columns: auto auto 1fr auto;
  align-items: center;
  gap: var(--space-sm);
  font-family: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  width: 100%;
  transition: transform var(--motion-fast) var(--ease-out),
              box-shadow var(--motion-fast) var(--ease-out);
}
.booking-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--bk-accent) 16%, transparent);
}
.booking-card:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
.bk-date, .bk-time {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--bk-accent);
}
.bk-time { color: var(--text-secondary); }
.bk-type {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.05px;
  grid-column: 1 / -1;
  margin-top: 2px;
}
.bk-people {
  display: flex;
  gap: var(--space-sm);
  font-size: 11px;
  color: var(--text-secondary);
  grid-column: 1 / -1;
}
.bk-person::before { content: "— "; opacity: .6; }
.bk-badge {
  display: inline-flex;
  align-items: center;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: .04em;
  justify-self: end;
}
.bk-badge.badge-success {
  background: color-mix(in srgb, var(--color-success) 15%, transparent);
  color: var(--color-success);
}
.bk-badge.badge-warning {
  background: color-mix(in srgb, var(--color-warning) 15%, transparent);
  color: var(--color-warning);
}
.bk-badge.badge-danger {
  background: color-mix(in srgb, var(--color-danger) 15%, transparent);
  color: var(--color-danger);
}
.empty-state {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  text-align: center; font-size: 12px; color: var(--text-muted); padding: 24px 0 18px;
}
.empty-state p { margin: 0; }
.empty-cta {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  color: var(--accent);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background var(--motion-fast) var(--ease-out);
}
.empty-cta:hover { background: color-mix(in srgb, var(--accent) 16%, transparent); }
.empty-cta:focus-visible { outline: none; box-shadow: var(--focus-ring); }
</style>
