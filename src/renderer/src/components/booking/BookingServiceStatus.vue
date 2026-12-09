<script setup lang="ts">
/**
 * BookingServiceStatus.vue - état de Microsoft (Teams, Outlook) et de l'envoi
 * d'e-mails, pour la page Rendez-vous.
 *
 * Était dans la barre latérale Rendez-vous, retirée par la navigation B.
 * Tout fonctionne : un seul indicateur discret. Sinon, un indicateur par
 * service pour voir tout de suite ce qui ne va pas.
 */
import { computed, onMounted, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import { useModalsStore } from '@/stores/modals'
import { useMicrosoftConnection } from '@/composables/useMicrosoftConnection'
import { useSmtpStatus } from '@/composables/useSmtpStatus'
import SmtpStatusModal from '@/components/booking/SmtpStatusModal.vue'

const appStore = useAppStore()
const modals = useModalsStore()
const { connected: msConnected, refresh: refreshMs } = useMicrosoftConnection()
const smtp = useSmtpStatus()
const showSmtpModal = ref(false)

const smtpState = computed<'ok' | 'warn' | 'ko'>(() => {
  const s = smtp.status.value
  if (!s || !s.configured) return 'ko'
  if (!s.reachable || !s.fromMatchesUser) return 'warn'
  return 'ok'
})
const smtpLabel = computed(() => {
  const s = smtp.status.value
  if (!s) return 'E-mail : état inconnu'
  if (!s.configured) return 'E-mail non configuré'
  if (!s.reachable) return 'Serveur e-mail injoignable'
  if (!s.fromMatchesUser) return 'E-mail : expéditeur non conforme'
  return 'E-mail opérationnel'
})
const allOk = computed(() => msConnected.value && smtpState.value === 'ok')

onMounted(() => {
  refreshMs()
  smtp.refresh()
})
</script>

<template>
  <div class="bss" role="group" aria-label="État des services">
    <button
      v-if="allOk"
      type="button"
      class="bss-chip"
      title="Microsoft et e-mail opérationnels : gérer dans les paramètres"
      @click="modals.settings = true"
    >
      <span class="bss-dot bss-dot--ok" aria-hidden="true" />Services connectés
    </button>
    <template v-else>
      <button
        type="button"
        class="bss-chip"
        :title="msConnected ? 'Microsoft connecté (Teams et Outlook) : gérer dans les paramètres' : 'Microsoft non connecté : configurer dans les paramètres'"
        @click="modals.settings = true"
      >
        <span class="bss-dot" :class="msConnected ? 'bss-dot--ok' : 'bss-dot--ko'" aria-hidden="true" />
        {{ msConnected ? 'Microsoft' : 'Microsoft non connecté' }}
      </button>
      <button
        type="button"
        class="bss-chip"
        :title="`${smtpLabel} : ouvrir le diagnostic`"
        @click="showSmtpModal = true"
      >
        <span class="bss-dot" :class="`bss-dot--${smtpState}`" aria-hidden="true" />
        {{ smtpState === 'ok' ? 'E-mail' : smtpLabel }}
      </button>
    </template>

    <SmtpStatusModal
      v-model="showSmtpModal"
      :default-test-email="appStore.currentUser?.email ?? ''"
    />
  </div>
</template>

<style scoped>
.bss { display: inline-flex; align-items: center; gap: 6px; }
.bss-chip {
  display: inline-flex; align-items: center; gap: 6px;
  height: 30px; padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font: inherit; font-size: 12px; font-weight: 600;
  white-space: nowrap; cursor: pointer;
}
.bss-chip:hover { border-color: var(--border-hover); color: var(--text-primary); }
.bss-chip:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.bss-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); flex-shrink: 0; }
.bss-dot--ok { background: var(--color-success); }
.bss-dot--warn { background: var(--color-warning); }
.bss-dot--ko { background: var(--color-danger); }

@media (max-width: 768px) {
  .bss { display: none; }
}
</style>
