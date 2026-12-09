<script setup lang="ts">
/**
 * BookingShell.vue — coque visuelle des pages publiques de RDV.
 *
 * v2.356 « Clair studieux » : fond uni, sans degrade ni motif.
 *   - Palette light : --bg #F6F7F9 / --text #12141A.
 *   - Dark mode auto via prefers-color-scheme : --bg #171A1F / --text #ECEEF2.
 *   - Padding responsive : large desktop, plein ecran mobile.
 *
 * Les vues filles (BookingPublicView, BookingCampaignView,
 * BookingPublicEventView) montent BookingFlow dans le slot. BookingFlow
 * herite ses couleurs via --bf-* tokens definis dans son style scoped,
 * deja accordes sur la palette landing.
 */
</script>

<template>
  <div class="booking-public-shell">
    <slot />
    <p class="booking-public-shell__brand">cursus.school</p>
  </div>
</template>

<style scoped>
.booking-public-shell {
  min-height: 100vh;
  min-height: 100dvh;
  background-color: #F6F7F9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: 56px 16px 32px;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: #12141A;
}

.booking-public-shell__brand {
  margin: 28px 0 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #94A3B8;
}

@media (prefers-color-scheme: dark) {
  .booking-public-shell {
    background-color: #171A1F;
    color: #ECEEF2;
  }
  .booking-public-shell__brand { color: #475569; }
}

@media (max-width: 640px) {
  .booking-public-shell { padding: 24px 0 24px; }
  .booking-public-shell__brand { display: none; }
}
</style>
