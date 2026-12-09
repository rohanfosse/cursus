/** SettingsIntegrations — services externes connectables (Page vive, Microsoft 365, iCal). */
<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import {
  Plug, Check, X, Globe, ExternalLink, Info,
  Calendar, Copy, RotateCw, Download, AlertCircle, BookOpen,
} from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { useMicrosoftConnection } from '@/composables/useMicrosoftConnection'
import { useCalendarFeed }        from '@/composables/useCalendarFeed'
import { usePageviveCle }         from '@/composables/usePageviveCle'
import { useConfirm }             from '@/composables/useConfirm'

const appStore = useAppStore()

// ── Microsoft 365 ────────────────────────────────────────────────────────────
const ms = useMicrosoftConnection()
const expiresText = computed(() => {
  if (!ms.expiresAt.value) return null
  const d = new Date(ms.expiresAt.value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
})

// ── iCal feed ────────────────────────────────────────────────────────────────
const feed = useCalendarFeed()
const feedCreatedText = computed(() => {
  if (!feed.createdAt.value) return null
  const d = new Date(feed.createdAt.value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
})

// ── Page vive ────────────────────────────────────────────────────────────────
// Cle de liaison creee dans Page vive ; verifiee par le serveur, gardee chiffree.
const pv = usePageviveCle()
const { confirm } = useConfirm()
const saisieCle = ref('')
const remplacement = ref(false)
const cleDateText = computed(() => {
  const s = pv.cle.value?.creeeLe
  if (!s) return null
  // datetime('now') de SQLite : UTC sans fuseau.
  const d = new Date(s.includes('T') ? s : `${s.replace(' ', 'T')}Z`)
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
})

async function enregistrerCle() {
  if (await pv.enregistrer(saisieCle.value)) {
    saisieCle.value = ''
    remplacement.value = false
  }
}

async function retirerCle() {
  const ok = await confirm({
    message: 'Retirer la clé Page vive ? Les promos reliées avec elle seront déliées.',
    confirmLabel: 'Retirer',
  })
  if (ok) await pv.retirer()
}

onMounted(() => {
  const tasks: Promise<void>[] = [feed.refresh()]
  if (appStore.isTeacher) {
    tasks.push(ms.refresh(), pv.refresh())
  }
  Promise.all(tasks).catch(() => { /* toasts handled in composables */ })
})
</script>

<template>
  <section class="stg-section">
    <div class="stg-section-header">
      <Plug :size="18" />
      <h3 class="stg-section-title">Intégrations</h3>
    </div>

    <!-- ══════════════ iCal — tous les utilisateurs ══════════════ -->
    <div class="stg-integration-card">
      <div class="stg-integration-head">
        <div class="stg-integration-logo ical-logo">
          <Calendar :size="18" />
        </div>
        <div class="stg-integration-meta">
          <h4 class="stg-integration-title">Abonnement calendrier (iCal)</h4>
          <p class="stg-integration-desc">
            Générez une URL privée pour abonner Google Agenda, Outlook, Apple
            Calendar ou Thunderbird à vos échéances et rappels Cursus. Les
            nouveaux événements apparaissent automatiquement (rafraîchissement
            côté client toutes les 15 minutes à 1 heure selon l'app).
          </p>
        </div>
        <span
          class="stg-integration-status"
          :class="feed.url.value ? 'ok' : 'ko'"
        >
          <Check v-if="feed.url.value" :size="12" />
          <X v-else :size="12" />
          {{ feed.url.value ? 'Actif' : 'Inactif' }}
        </span>
      </div>

      <!-- Pas encore genere -->
      <div v-if="!feed.url.value" class="stg-integration-actions">
        <button
          class="btn-cta"
          :disabled="feed.loading.value"
          @click="feed.rotate()"
        >
          <Calendar :size="14" />
          {{ feed.loading.value ? 'Génération...' : 'Générer mon lien d\'abonnement' }}
        </button>
      </div>

      <!-- URL active -->
      <template v-else>
        <div class="stg-feed-url">
          <input
            :value="feed.url.value"
            readonly
            class="stg-feed-url-input"
            @click="($event.target as HTMLInputElement).select()"
          />
          <button
            class="stg-feed-btn"
            :disabled="feed.loading.value"
            title="Copier l'URL"
            @click="feed.copyUrl()"
          >
            <Copy :size="14" />
          </button>
        </div>

        <div v-if="feedCreatedText" class="stg-integration-info">
          <Info :size="12" />
          <span>Généré le {{ feedCreatedText }}</span>
        </div>

        <div class="stg-integration-actions">
          <button
            class="stg-btn stg-btn-ghost"
            :disabled="feed.loading.value"
            @click="feed.rotate()"
          >
            <RotateCw :size="14" />
            Régénérer
          </button>
          <button
            class="stg-btn stg-btn-danger"
            :disabled="feed.loading.value"
            @click="feed.revoke()"
          >
            <X :size="14" />
            Révoquer
          </button>
        </div>

        <div class="stg-feed-warning">
          <AlertCircle :size="12" />
          <span>
            Cette URL contient un secret. Ne la partagez pas — régénérez-la si
            vous pensez qu'elle a fuité.
          </span>
        </div>
      </template>

      <details class="stg-integration-help">
        <summary>
          <ExternalLink :size="12" />
          Comment s'abonner ?
        </summary>
        <div class="stg-feed-steps">
          <div class="stg-feed-step">
            <strong>Google Agenda</strong>
            <p>Agenda -> Autres agendas -> "+" -> Depuis une URL -> collez l'URL.</p>
          </div>
          <div class="stg-feed-step">
            <strong>Outlook (Web/Desktop)</strong>
            <p>Calendrier -> Ajouter un calendrier -> S'abonner depuis le Web -> collez l'URL.</p>
          </div>
          <div class="stg-feed-step">
            <strong>Apple Calendar (macOS / iOS)</strong>
            <p>Fichier -> Nouvel abonnement à un calendrier -> collez l'URL. Sur iOS : Réglages -> Calendrier -> Comptes -> Ajouter -> Autre.</p>
          </div>
          <div class="stg-feed-step">
            <strong>Thunderbird</strong>
            <p>Calendrier -> Nouveau calendrier -> Sur le réseau -> iCalendar (ICS) -> collez l'URL.</p>
          </div>
        </div>
      </details>
    </div>

    <!-- ══════════════ Microsoft 365 — teachers only ══════════════ -->
    <template v-if="appStore.isTeacher">
      <!-- ══════════════ Page vive ══════════════ -->
      <div class="stg-integration-card">
        <div class="stg-integration-head">
          <div class="stg-integration-logo ical-logo">
            <BookOpen :size="18" />
          </div>
          <div class="stg-integration-meta">
            <h4 class="stg-integration-title">Page vive</h4>
            <p class="stg-integration-desc">
              Reliez vos promos à leur espace Page vive : vos élèves l'ouvriront
              depuis Cursus. Créez la clé dans Page vive (Réglages, Enseignement,
              Cursus), puis collez-la ici.
            </p>
          </div>
          <span class="stg-integration-status" :class="pv.cle.value ? 'ok' : 'ko'">
            <Check v-if="pv.cle.value" :size="12" />
            <X v-else :size="12" />
            {{ pv.cle.value ? 'Clé enregistrée' : 'Pas de clé' }}
          </span>
        </div>

        <template v-if="pv.cle.value && !remplacement">
          <div class="stg-integration-info">
            <Info :size="12" />
            <span>
              Clé <code>{{ pv.cle.value.debut }}…</code>
              <template v-if="cleDateText"> enregistrée le {{ cleDateText }}</template>
            </span>
          </div>
          <div class="stg-integration-actions">
            <button class="stg-btn stg-btn-ghost" :disabled="pv.enCours.value" @click="remplacement = true">
              <RotateCw :size="14" />
              Remplacer
            </button>
            <button class="stg-btn stg-btn-danger" :disabled="pv.enCours.value" @click="retirerCle">
              <X :size="14" />
              Retirer
            </button>
          </div>
        </template>

        <template v-else>
          <form class="stg-feed-url" @submit.prevent="enregistrerCle">
            <input
              v-model="saisieCle"
              type="password"
              autocomplete="off"
              spellcheck="false"
              placeholder="pv_…"
              class="stg-feed-url-input"
              aria-label="Clé de liaison Page vive"
            />
            <button type="submit" class="btn-cta" :disabled="!saisieCle.trim() || pv.enCours.value">
              {{ pv.enCours.value ? 'Vérification…' : 'Enregistrer' }}
            </button>
          </form>
          <div v-if="pv.cle.value" class="stg-integration-actions">
            <button class="stg-btn stg-btn-ghost" :disabled="pv.enCours.value" @click="remplacement = false; saisieCle = ''">
              Annuler
            </button>
          </div>
        </template>

        <div class="stg-feed-warning">
          <AlertCircle :size="12" />
          <span>
            Cette clé ouvre vos promos Page vive : ne la partagez pas. Si elle a
            fuité, révoquez-la dans Page vive puis retirez-la ici.
          </span>
        </div>
      </div>

      <div class="stg-integration-card">
        <div class="stg-integration-head">
          <div class="stg-integration-logo ms-logo">
            <svg viewBox="0 0 23 23" width="22" height="22">
              <rect x="1"  y="1"  width="10" height="10" fill="#f25022" />
              <rect x="12" y="1"  width="10" height="10" fill="#7fba00" />
              <rect x="1"  y="12" width="10" height="10" fill="#00a4ef" />
              <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
            </svg>
          </div>
          <div class="stg-integration-meta">
            <h4 class="stg-integration-title">Microsoft Outlook</h4>
            <p class="stg-integration-desc">
              Synchroniser votre calendrier Outlook avec l'agenda Cursus. Les
              événements Outlook apparaissent dans la vue agenda et peuvent
              être filtrés indépendamment.
            </p>
          </div>
          <span class="stg-integration-status" :class="ms.connected.value ? 'ok' : 'ko'">
            <Check v-if="ms.connected.value" :size="12" />
            <X v-else :size="12" />
            {{ ms.connected.value ? 'Connecté' : 'Non connecté' }}
          </span>
        </div>

        <div v-if="ms.connected.value && expiresText" class="stg-integration-info">
          <Info :size="12" />
          <span>Jeton valide jusqu'au {{ expiresText }} (renouvellement automatique)</span>
        </div>

        <div class="stg-integration-actions">
          <button
            v-if="!ms.connected.value"
            class="btn-cta"
            :disabled="ms.loading.value"
            @click="ms.connect()"
          >
            <Globe :size="14" />
            {{ ms.loading.value ? 'Ouverture...' : 'Connecter Microsoft' }}
          </button>
          <button
            v-else
            class="btn-danger"
            :disabled="ms.loading.value"
            @click="ms.disconnect()"
          >
            <X :size="14" />
            Déconnecter
          </button>
        </div>

        <details class="stg-integration-help">
          <summary>
            <ExternalLink :size="12" />
            Comment ça marche ?
          </summary>
          <ol class="stg-integration-steps">
            <li>Cliquez sur "Connecter Microsoft" — votre navigateur s'ouvre.</li>
            <li>Connectez-vous avec votre compte Microsoft (pro ou perso).</li>
            <li>Acceptez les permissions demandées (Calendrier).</li>
            <li>Revenez dans Cursus — l'intégration s'active automatiquement.</li>
          </ol>
          <p class="stg-integration-note">
            Les données restent entre vous et Microsoft. Cursus stocke
            uniquement les jetons chiffrés localement pour pouvoir relire votre
            calendrier. Vous pouvez vous déconnecter à tout moment, ce qui révoque
            immédiatement l'accès.
          </p>
        </details>
      </div>
    </template>
  </section>
</template>

<style scoped>
.stg-integration-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px;
  margin-top: 12px;
  background: var(--bg-hover);
}

.stg-integration-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.stg-integration-logo {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border-radius: var(--radius-sm);
  padding: 4px;
  color: #24292e;
}

.stg-integration-logo.ical-logo {
  background: var(--accent-subtle);
  color: var(--accent);
}

.stg-integration-meta { flex: 1; min-width: 0; }

.stg-integration-title {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.stg-integration-desc {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.stg-integration-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  flex-shrink: 0;
  white-space: nowrap;
}
.stg-integration-status.ok {
  background: rgba(34, 197, 94, .15);
  color: rgb(34, 197, 94);
}
.stg-integration-status.ko {
  background: rgba(148, 163, 184, .15);
  color: var(--text-muted);
}

.stg-integration-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 6px 10px;
  font-size: 11px;
  color: var(--text-muted);
  background: rgba(59, 130, 246, .08);
  border-radius: var(--radius-sm);
}
.stg-integration-info code {
  font-size: 10.5px;
  padding: 1px 5px;
  background: var(--bg-elevated);
  border-radius: 3px;
}

.stg-integration-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.stg-integration-help {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--border);
  font-size: 12px;
}
.stg-integration-help summary {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  color: var(--text-secondary);
  font-weight: 500;
}
.stg-integration-help summary:hover { color: var(--text-primary); }

.stg-integration-steps {
  margin: 8px 0 0;
  padding-left: 22px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.stg-integration-note {
  margin: 10px 0 0;
  font-size: 11px;
  color: var(--text-muted);
  font-style: italic;
  line-height: 1.5;
}

/* ── iCal feed ───────────────────────────────────────────────────────────── */
.stg-feed-url {
  display: flex;
  gap: 6px;
  margin-top: 12px;
}
.stg-feed-url-input {
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  font-family: ui-monospace, 'Consolas', monospace;
  font-size: 11.5px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
}
.stg-feed-btn {
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  transition: background .12s, color .12s;
}
.stg-feed-btn:hover:not(:disabled) {
  background: var(--bg-active);
  color: var(--text-primary);
}

.stg-feed-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  padding: 8px 10px;
  font-size: 11px;
  color: #b45309;
  background: rgba(245, 158, 11, .1);
  border: 1px solid rgba(245, 158, 11, .25);
  border-radius: var(--radius-sm);
  line-height: 1.4;
}
:global(.high-contrast) .stg-feed-warning { color: #fbbf24; }

.stg-feed-steps {
  margin: 10px 0 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.stg-feed-step strong {
  display: block;
  font-size: 12px;
  color: var(--text-primary);
  margin-bottom: 2px;
}
.stg-feed-step p {
  margin: 0;
  font-size: 11.5px;
  color: var(--text-secondary);
  line-height: 1.45;
}

/* ── Boutons partages ────────────────────────────────────────────────────── */
.btn-primary,
.btn-cta,
.btn-danger,
.stg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 12.5px;
  font-weight: 600;
  font-family: var(--font);
  cursor: pointer;
  transition: all .12s;
}
.btn-primary {
  background: var(--accent);
  color: #fff;
}
.btn-primary:hover:not(:disabled) { filter: brightness(1.1); }
.btn-primary:disabled { opacity: .5; cursor: not-allowed; }
.btn-cta {
  background: var(--cta);
  color: #fff;
}
.btn-cta:hover:not(:disabled) { background: var(--cta-hover); }
.btn-cta:disabled { opacity: .5; cursor: not-allowed; }

.btn-danger,
.stg-btn-danger {
  background: rgba(var(--color-danger-rgb), .1);
  color: var(--color-danger);
  border: 1px solid rgba(var(--color-danger-rgb), .2);
}
.btn-danger:hover:not(:disabled),
.stg-btn-danger:hover:not(:disabled) {
  background: rgba(var(--color-danger-rgb), .18);
  border-color: rgba(var(--color-danger-rgb), .35);
}

.stg-btn-ghost {
  background: var(--bg-hover);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}
.stg-btn-ghost:hover:not(:disabled) {
  background: var(--bg-active);
  border-color: var(--border-input);
  color: var(--text-primary);
}
</style>
