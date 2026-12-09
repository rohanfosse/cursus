<script setup lang="ts">
/**
 * DemoLandingView - ecran d'entree du mode demo.
 *
 * Affiche un choix prof / etudiant. Au clic :
 *  1. POST /api/demo/start { role }
 *  2. Stocke le token (prefixe `demo-`) via window.api.setToken
 *  3. Hydrate le store avec le `currentUser` retourne (incluant demo: true)
 *  4. router.replace('/dashboard')
 *
 * Si une session demo existe deja (token demo- dans localStorage), on la
 * reutilise et on saute directement vers le dashboard.
 */
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useToast } from '@/composables/useToast'
import { useBentoPrefs } from '@/composables/useBentoPrefs'
import { useTeacherBento } from '@/composables/useTeacherBento'
import { STORAGE_KEYS } from '@/constants'
import { GraduationCap, UserCog, ArrowRight, Info, ArrowLeft } from 'lucide-vue-next'
import logoUrl from '@/assets/logo.png'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const { showToast } = useToast()

const submitting = ref<'student' | 'teacher' | null>(null)
const errorMsg = ref('')

// Auto-start si la landing a passe ?role=teacher|student. Saute l'ecran de
// choix : un visiteur qui a clique "Tester cote prof" depuis la landing ne
// devrait pas re-piocher son role ici.
const autoStarting = computed(() => {
  const r = route.query.role
  return r === 'student' || r === 'teacher'
})

// Si l'utilisateur a deja une vraie session (compte loggue, non-demo), on la
// backup avant de demarrer la demo. La demo et le compte reel sont totalement
// independants : le bouton "Quitter la demo" du DemoBanner restaurera la
// session reelle. NE PAS rediriger vers /dashboard si deja loggue — on veut
// que l'utilisateur puisse explorer la demo meme avec un compte actif.
const hasRealSession = computed(() => {
  return !!appStore.currentUser && !appStore.currentUser.demo
})

async function startDemo(role: 'student' | 'teacher') {
  if (submitting.value) return
  submitting.value = role
  errorMsg.value = ''
  try {
    // Backup de la session reelle si elle existe (cf. DemoBanner pour la
    // restauration). Stocke a l'identique de cc_session — meme schema.
    if (hasRealSession.value && appStore.currentUser) {
      try {
        localStorage.setItem(
          STORAGE_KEYS.SESSION_BACKUP,
          JSON.stringify(appStore.currentUser),
        )
      } catch { /* localStorage plein : on continue, l'utilisateur perdra sa
                   session reelle apres la demo, c'est un edge case */ }
    }

    // Appel direct /api/demo/start (pas via window.api : la session demo
    // n'est pas encore cree, donc pas encore de token a poser).
    const serverUrl = (import.meta.env.VITE_SERVER_URL as string)
      || (import.meta.env.DEV ? 'http://localhost:3001' : window.location.origin)
    const res = await fetch(`${serverUrl}/api/demo/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    })
    const json = await res.json() as {
      ok: boolean
      data?: { token: string; currentUser: import('@/types').User }
      error?: string
    }
    if (!json.ok || !json.data) {
      errorMsg.value = json.error || 'Impossible de démarrer la démo.'
      submitting.value = null
      return
    }
    // Pose le token + hydrate le store comme un login normal. Le store
    // `login()` ecrase cc_session ; le backup reste intact dans
    // SESSION_BACKUP pour le restore au sortir.
    window.api.setToken?.(json.data.token)
    appStore.login(json.data.currentUser)

    // Applique un preset de bento curate selon le role : seuls les widgets
    // dont les donnees sont presentes dans le seed demo sont visibles
    // (evite les empty states qui donnent l'impression que les features
    // ne marchent pas). Idempotent — chaque demo session repart de zero.
    try {
      if (role === 'teacher') useTeacherBento().applyDemoPreset()
      else useBentoPrefs().applyDemoPreset()
    } catch { /* non bloquant */ }

    showToast('Démo démarrée. Bonne exploration !', 'success')
    router.replace('/dashboard')
  } catch (err) {
    errorMsg.value = (err as Error).message || 'Erreur réseau.'
    submitting.value = null
  }
}

function backToApp() {
  router.replace('/dashboard')
}

// Auto-start si role valide en query : on declenche immediatement startDemo
// au mount. L'ecran montre un spinner pendant le call /api/demo/start. En cas
// d'erreur, on tombe sur l'ecran normal avec le message d'erreur visible.
onMounted(() => {
  const r = route.query.role
  if (r === 'student' || r === 'teacher') {
    void startDemo(r)
  }
})
</script>

<template>
  <!-- Auto-start : ecran de chargement leger pendant qu'on demarre la session
       demo. On reste sur cet etat jusqu'a la redirection vers /dashboard ou
       jusqu'a une erreur (qui fait tomber sur le picker classique). -->
  <div v-if="autoStarting && !errorMsg" class="demo-landing">
    <div class="demo-card demo-card--loading">
      <img :src="logoUrl" class="demo-logo" alt="Cursus" />
      <h1 class="demo-title">Démarrage de la démo...</h1>
      <p class="demo-subtitle">
        Un instant, nous préparons votre espace
        <strong>{{ route.query.role === 'teacher' ? 'enseignant' : 'étudiant' }}</strong>.
      </p>
      <div class="demo-spinner" aria-hidden="true"></div>
    </div>
  </div>

  <div v-else class="demo-landing">
    <div class="demo-card">
      <img :src="logoUrl" class="demo-logo" alt="Cursus" />
      <h1 class="demo-title">Tester Cursus en démonstration</h1>
      <p class="demo-subtitle">
        Aucune inscription. Données fictives, régénérées après 24 h.<br />
        Choisissez votre point de vue pour explorer l'app.
      </p>

      <!-- Bandeau si l'utilisateur a deja une vraie session : on lui dit
           clairement que la demo est independante et qu'il pourra revenir. -->
      <div v-if="hasRealSession" class="demo-existing-session">
        <span class="demo-existing-text">
          Vous êtes déjà connecté en tant que <strong>{{ appStore.currentUser?.name }}</strong>.
          La démo est indépendante : votre session réelle sera restaurée automatiquement
          quand vous cliquerez sur <em>Quitter la démo</em>.
        </span>
        <button type="button" class="demo-existing-back" @click="backToApp">
          <ArrowLeft :size="13" /> Retour à mon app
        </button>
      </div>

      <div class="demo-roles">
        <button
          type="button"
          class="demo-role"
          :class="{ 'demo-role--loading': submitting === 'student' }"
          :disabled="submitting !== null"
          @click="startDemo('student')"
        >
          <div class="demo-role-icon demo-role-icon--student">
            <GraduationCap :size="28" />
          </div>
          <div class="demo-role-body">
            <span class="demo-role-title">Étudiant</span>
            <span class="demo-role-desc">
              Consultez les devoirs, discutez dans les canaux, ouvrez un cours pour lire un chapitre.
            </span>
          </div>
          <ArrowRight :size="18" class="demo-role-arrow" />
        </button>

        <button
          type="button"
          class="demo-role"
          :class="{ 'demo-role--loading': submitting === 'teacher' }"
          :disabled="submitting !== null"
          @click="startDemo('teacher')"
        >
          <div class="demo-role-icon demo-role-icon--teacher">
            <UserCog :size="28" />
          </div>
          <div class="demo-role-body">
            <span class="demo-role-title">Enseignant</span>
            <span class="demo-role-desc">
              Créez un devoir, envoyez un message à la promo, gérez les ressources et le tableau de bord.
            </span>
          </div>
          <ArrowRight :size="18" class="demo-role-arrow" />
        </button>
      </div>

      <Transition name="err-pop">
        <div v-if="errorMsg" class="demo-error">{{ errorMsg }}</div>
      </Transition>

      <div class="demo-info">
        <Info :size="13" />
        <span>
          Vos données de démo sont isolées des autres visiteurs et seront effacées automatiquement.
          À tout moment, vous pouvez <a href="https://app.cursus.school/login">créer un compte</a> pour conserver vos données.
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo-landing {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-lg);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent) 8%, var(--bg-main)) 0%,
    var(--bg-main) 60%
  );
}

.demo-card {
  width: 100%;
  max-width: 560px;
  padding: var(--space-xl) var(--space-xl) var(--space-lg);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--elevation-2);
  text-align: center;
}

.demo-logo {
  width: 56px;
  height: 56px;
  margin: 0 auto var(--space-md);
  border-radius: var(--radius-lg);
}

.demo-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--text-primary);
  margin-bottom: 6px;
  letter-spacing: -0.4px;
}

.demo-subtitle {
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.5;
  margin-bottom: var(--space-lg);
}

.demo-roles {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.demo-role {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-main);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  color: var(--text-primary);
  transition:
    border-color var(--motion-fast) var(--ease-out),
    background var(--motion-fast) var(--ease-out),
    transform var(--motion-fast) var(--ease-spring);
}
.demo-role:hover:not(:disabled) {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 5%, var(--bg-main));
  transform: translateY(-1px);
}
.demo-role:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
.demo-role:disabled {
  opacity: .55;
  cursor: not-allowed;
}
.demo-role--loading {
  border-color: var(--accent);
}

.demo-role-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: var(--radius);
  flex-shrink: 0;
}
.demo-role-icon--student {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  color: var(--accent);
}
.demo-role-icon--teacher {
  background: color-mix(in srgb, var(--color-cctl) 14%, transparent);
  color: var(--color-cctl);
}

.demo-role-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
  min-width: 0;
}
.demo-role-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}
.demo-role-desc {
  font-size: 12.5px;
  color: var(--text-muted);
  line-height: 1.4;
}
.demo-role-arrow {
  color: var(--text-muted);
  flex-shrink: 0;
  transition: transform var(--motion-fast) var(--ease-out), color var(--motion-fast) var(--ease-out);
}
.demo-role:hover:not(:disabled) .demo-role-arrow {
  color: var(--accent);
  transform: translateX(3px);
}

.demo-error {
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 40%, transparent);
  border-radius: var(--radius-sm);
  color: var(--color-danger);
  font-size: 12.5px;
  font-weight: 500;
}

.demo-info {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding-top: var(--space-md);
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--text-muted);
  line-height: 1.5;
  text-align: left;
}
.demo-info svg { flex-shrink: 0; margin-top: 2px; color: var(--accent); }
.demo-info a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
.demo-info a:hover { color: var(--text-primary); }

/* Bandeau "session reelle existante" - rappel que la demo est independante */
.demo-existing-session {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  margin-bottom: var(--space-md);
  background: color-mix(in srgb, var(--color-warning) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-warning) 35%, transparent);
  border-radius: var(--radius-sm);
  text-align: left;
}
.demo-existing-text {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
}
.demo-existing-text strong { color: var(--text-primary); }
.demo-existing-text em { color: var(--text-primary); font-style: normal; font-weight: 600; }
.demo-existing-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-start;
  padding: 4px 10px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease-out), color var(--motion-fast) var(--ease-out);
}
.demo-existing-back:hover { border-color: var(--accent); color: var(--accent); }
.demo-existing-back:focus-visible { outline: none; box-shadow: var(--focus-ring); }

.err-pop-enter-active { transition: opacity var(--motion-fast) var(--ease-out); }
.err-pop-leave-active { transition: opacity var(--motion-fast) var(--ease-out); }
.err-pop-enter-from, .err-pop-leave-to { opacity: 0; }

/* Auto-start : carte de chargement plus aeree, sans liste de roles */
.demo-card--loading { padding-bottom: var(--space-xl); }
.demo-spinner {
  width: 32px;
  height: 32px;
  margin: var(--space-md) auto 0;
  border: 3px solid color-mix(in srgb, var(--accent) 20%, transparent);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: demoSpin 800ms linear infinite;
}
@keyframes demoSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .demo-spinner { animation-duration: 2.4s; }
}
</style>
