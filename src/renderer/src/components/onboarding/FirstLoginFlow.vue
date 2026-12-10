<script setup lang="ts">
/**
 * Première connexion, en une seule fenêtre. Remplace trois fenêtres qui
 * s'enchaînaient : la confidentialité (« J'ai compris »), le mot de passe
 * imposé, puis l'assistant de bienvenue.
 *
 * Étapes, selon le compte :
 *   - mot de passe : compte créé avec un mot de passe temporaire ;
 *   - photo et salons : étudiant qui n'a pas encore fait l'accueil.
 * La confidentialité devient une mention sous la première étape, avec un
 * lien vers la politique complète.
 */
import { ref, computed, onMounted } from 'vue'
import { Camera, Hash, Megaphone, ChevronLeft, Shield } from 'lucide-vue-next'
import type { User } from '@/types'
import { avatarColor } from '@/utils/format'
import { STORAGE_KEYS } from '@/constants'
import { usePasswordChange } from '@/composables/usePasswordChange'
import PasswordFields from '@/components/auth/PasswordFields.vue'

type Step = 'password' | 'photo' | 'channels'

const props = defineProps<{
  user: User
  needsPassword: boolean
  needsOnboarding: boolean
  channels: Array<{ id: number; name: string; type: string; description?: string | null }>
}>()
const emit = defineEmits<{ complete: [] }>()

// Liste figée à l'ouverture : une fois le mot de passe enregistré,
// needsPassword passe à false mais l'étape doit rester comptée.
const steps: Step[] = [
  ...(props.needsPassword ? ['password' as const] : []),
  ...(props.needsOnboarding ? ['photo' as const, 'channels' as const] : []),
]
const index = ref(0)
const step = computed(() => steps[index.value])
const isFirst = computed(() => index.value === 0)
const isLast = computed(() => index.value === steps.length - 1)
const passwordDone = ref(false)
const direction = ref<'forward' | 'backward'>('forward')

const firstName = computed(() => props.user.name.split(/\s+/)[0] || props.user.name)

// La mention de confidentialité tient lieu de la fenêtre « J'ai compris ».
onMounted(() => {
  try { localStorage.setItem(STORAGE_KEYS.PRIVACY_SEEN, '1') } catch { /* stockage indisponible */ }
})
function openPrivacy() {
  ;(window as Window & { __cursusShowPrivacy?: () => void }).__cursusShowPrivacy?.()
}

function next() {
  if (isLast.value) { emit('complete'); return }
  direction.value = 'forward'
  index.value++
}
const canGoBack = computed(() => index.value > 0 && steps[index.value - 1] !== 'password')
function back() {
  if (!canGoBack.value) return
  direction.value = 'backward'
  index.value--
}

// ── Mot de passe ────────────────────────────────────────────────────────────
const form = usePasswordChange()
async function submitPassword() {
  if (passwordDone.value) { next(); return }
  if (await form.save()) {
    passwordDone.value = true
    next()
  }
}

// ── Photo ───────────────────────────────────────────────────────────────────
const photo = ref<string | null>(props.user.photo_data)
const savingPhoto = ref(false)
const photoChanged = computed(() => !!photo.value && photo.value !== props.user.photo_data)
async function pickPhoto() {
  const res = await window.api.openImageDialog()
  if (res?.ok && res.data) photo.value = res.data
}
async function submitPhoto() {
  if (photoChanged.value) {
    savingPhoto.value = true
    try {
      await window.api.updateStudentPhoto({ studentId: props.user.id, photoData: photo.value })
    } catch { /* la photo pourra être ajoutée plus tard depuis le profil */ }
    finally { savingPhoto.value = false }
  }
  next()
}

// ── Salons ──────────────────────────────────────────────────────────────────
const chatChannels = computed(() => props.channels.filter((c) => c.type === 'chat'))
const annonceChannels = computed(() => props.channels.filter((c) => c.type === 'annonce'))

const nextLabel = computed(() => (isLast.value ? 'Entrer dans Cursus' : 'Continuer'))
</script>

<template>
  <Teleport to="body">
    <div class="flf-overlay">
      <div class="flf-card" role="dialog" aria-modal="true" aria-labelledby="flf-title">
        <header class="flf-top">
          <span class="flf-meta">
            <template v-if="user.promo_name">{{ user.promo_name }}<span aria-hidden="true"> · </span></template>
            <template v-if="steps.length > 1">Étape {{ index + 1 }} sur {{ steps.length }}</template>
          </span>
          <div v-if="steps.length > 1" class="flf-progress" aria-hidden="true">
            <span v-for="(s, i) in steps" :key="s" class="flf-seg" :class="{ on: i <= index }" />
          </div>
        </header>

        <Transition :name="direction === 'forward' ? 'flf-next' : 'flf-prev'" mode="out-in">
          <!-- Mot de passe -->
          <form v-if="step === 'password'" key="password" class="flf-step" @submit.prevent="submitPassword">
            <h2 id="flf-title" class="flf-title">Bienvenue, {{ firstName }}</h2>
            <p class="flf-desc">
              Choisissez votre mot de passe personnel. Il remplace le mot de passe
              temporaire que vous venez d'utiliser.
            </p>
            <PasswordFields :form="form" current-label="Mot de passe temporaire" @submit="submitPassword" />
            <div class="flf-actions">
              <span />
              <button type="submit" class="flf-primary" :disabled="!form.canSubmit || form.saving">
                {{ form.saving ? 'Enregistrement…' : nextLabel }}
              </button>
            </div>
          </form>

          <!-- Photo -->
          <div v-else-if="step === 'photo'" key="photo" class="flf-step">
            <h2 id="flf-title" class="flf-title">{{ isFirst ? `Bienvenue, ${firstName}` : 'Votre photo' }}</h2>
            <p class="flf-desc">
              Une photo aide votre promotion et vos enseignants à vous reconnaître.
              Facultatif, vous pourrez la changer depuis votre profil.
            </p>
            <div class="flf-photo">
              <div class="flf-avatar" :style="{ background: photo ? 'none' : avatarColor(user.name) }">
                <img v-if="photo" :src="photo" alt="" class="flf-avatar-img" />
                <span v-else class="flf-avatar-initials">{{ user.avatar_initials }}</span>
              </div>
              <button type="button" class="flf-secondary" @click="pickPhoto">
                <Camera :size="15" />
                {{ photo ? 'Changer la photo' : 'Choisir une photo' }}
              </button>
            </div>
            <div class="flf-actions">
              <button v-if="canGoBack" type="button" class="flf-ghost" @click="back"><ChevronLeft :size="16" /> Retour</button>
              <span v-else />
              <button v-if="photoChanged" type="button" class="flf-primary" :disabled="savingPhoto" @click="submitPhoto">
                {{ savingPhoto ? 'Enregistrement…' : nextLabel }}
              </button>
              <button v-else type="button" class="flf-ghost flf-skip" @click="next">Passer</button>
            </div>
          </div>

          <!-- Salons -->
          <div v-else-if="step === 'channels'" key="channels" class="flf-step">
            <h2 id="flf-title" class="flf-title">Vos salons</h2>
            <p class="flf-desc">Les salons de votre promotion. Vous les retrouverez dans Messages.</p>
            <div class="flf-channels">
              <div v-if="annonceChannels.length" class="flf-group">
                <span class="flf-group-label">Annonces</span>
                <div v-for="ch in annonceChannels" :key="ch.id" class="flf-channel">
                  <Megaphone :size="14" class="flf-channel-icon" /> {{ ch.name }}
                </div>
              </div>
              <div v-if="chatChannels.length" class="flf-group">
                <span class="flf-group-label">Discussion</span>
                <div v-for="ch in chatChannels" :key="ch.id" class="flf-channel">
                  <Hash :size="14" class="flf-channel-icon" /> {{ ch.name }}
                </div>
              </div>
              <p v-if="!chatChannels.length && !annonceChannels.length" class="flf-empty">
                Aucun salon pour le moment. Votre enseignant les ouvrira bientôt.
              </p>
            </div>
            <div class="flf-actions">
              <button v-if="canGoBack" type="button" class="flf-ghost" @click="back"><ChevronLeft :size="16" /> Retour</button>
              <span v-else />
              <button type="button" class="flf-primary" @click="next">{{ nextLabel }}</button>
            </div>
          </div>
        </Transition>

        <footer v-if="isFirst" class="flf-privacy">
          <Shield :size="14" class="flf-privacy-icon" />
          <p>
            Vos données restent sur un serveur hébergé en France et ne sont
            transmises à personne.
            <button type="button" class="flf-link" @click="openPrivacy">Politique de confidentialité</button>
          </p>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.flf-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: rgba(16, 20, 26, .55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.flf-card {
  width: 100%;
  max-width: 460px;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: var(--bg-modal);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--elevation-3);
  display: flex;
  flex-direction: column;
}

/* En-tête : promo, étape, progression */
.flf-top { padding: 20px 28px 0; display: flex; flex-direction: column; gap: 8px; }
.flf-meta { font-size: 12px; color: var(--text-muted); min-height: 16px; }
.flf-progress { display: flex; gap: 4px; }
.flf-seg { flex: 1; height: 3px; border-radius: 2px; background: var(--border); transition: background var(--motion-base) var(--ease-out); }
.flf-seg.on { background: var(--accent); }

.flf-step { padding: 16px 28px 24px; display: flex; flex-direction: column; }
.flf-title { font-size: 20px; font-weight: 700; color: var(--text-primary); margin: 0 0 6px; }
.flf-desc { font-size: 14px; color: var(--text-secondary); line-height: 1.5; margin: 0 0 20px; }

/* Actions */
.flf-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 24px; }
.flf-primary {
  height: 40px;
  padding: 0 20px;
  background: var(--cta);
  color: #fff;
  border: none;
  border-radius: var(--radius);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.flf-primary:hover:not(:disabled) { background: var(--cta-hover); }
.flf-primary:disabled { opacity: .5; cursor: not-allowed; }
.flf-primary:focus-visible,
.flf-secondary:focus-visible,
.flf-ghost:focus-visible,
.flf-link:focus-visible { outline: var(--focus-ring); outline-offset: var(--focus-offset); }

.flf-secondary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  background: var(--bg-modal);
  color: var(--text-primary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.flf-secondary:hover { border-color: var(--text-muted); }

.flf-ghost {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 36px;
  padding: 0 8px 0 4px;
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  border-radius: var(--radius-sm);
}
.flf-ghost:hover { color: var(--text-primary); }
.flf-skip { padding: 0 12px; font-weight: 500; }

/* Photo */
.flf-photo { display: flex; align-items: center; gap: 16px; }
.flf-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
  flex-shrink: 0;
}
.flf-avatar-img { width: 100%; height: 100%; object-fit: cover; }
.flf-avatar-initials { font-size: 24px; font-weight: 700; color: #fff; }

/* Salons */
.flf-channels { display: flex; flex-direction: column; gap: 14px; max-height: 240px; overflow-y: auto; }
.flf-group { display: flex; flex-direction: column; gap: 4px; }
.flf-group-label { font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 2px; }
.flf-channel {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}
.flf-channel-icon { color: var(--text-muted); flex-shrink: 0; }
.flf-empty { font-size: 13px; color: var(--text-muted); margin: 0; }

/* Mention de confidentialité */
.flf-privacy {
  display: flex;
  gap: 8px;
  padding: 14px 28px 18px;
  border-top: 1px solid var(--border);
}
.flf-privacy-icon { color: var(--text-muted); flex-shrink: 0; margin-top: 2px; }
.flf-privacy p { margin: 0; font-size: 12px; line-height: 1.5; color: var(--text-muted); }
.flf-link {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

/* Transitions entre étapes */
.flf-next-enter-active, .flf-next-leave-active,
.flf-prev-enter-active, .flf-prev-leave-active { transition: opacity var(--motion-fast) var(--ease-out), transform var(--motion-fast) var(--ease-out); }
.flf-next-enter-from, .flf-prev-leave-to { opacity: 0; transform: translateX(12px); }
.flf-next-leave-to, .flf-prev-enter-from { opacity: 0; transform: translateX(-12px); }

@media (max-width: 520px) {
  .flf-overlay { padding: 0; align-items: stretch; }
  .flf-card { max-width: none; max-height: none; border: none; border-radius: 0; box-shadow: none; }
  .flf-top { padding: 20px 20px 0; }
  .flf-step { padding: 16px 20px 24px; flex: 1; }
  .flf-actions { margin-top: auto; padding-top: 24px; }
  .flf-primary { height: 48px; flex: 1; }
  .flf-privacy { padding: 14px 20px 20px; }
}
</style>
