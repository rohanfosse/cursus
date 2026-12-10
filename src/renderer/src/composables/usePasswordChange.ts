/**
 * Formulaire de changement de mot de passe, partagé par la modale des
 * Paramètres et par la première connexion (FirstLoginFlow).
 */
import { ref, computed, reactive } from 'vue'
import { useAppStore } from '@/stores/app'
import { useApi } from '@/composables/useApi'

export function usePasswordChange() {
  const appStore = useAppStore()
  const { api } = useApi()

  const currentPwd  = ref('')
  const newPwd      = ref('')
  const confirmPwd  = ref('')
  const saving      = ref(false)
  const showCurrent = ref(false)
  const showNew     = ref(false)
  const showConfirm = ref(false)

  const criteria = computed(() => ({
    length:    newPwd.value.length >= 8,
    uppercase: /[A-Z]/.test(newPwd.value),
    number:    /[0-9]/.test(newPwd.value),
    special:   /[^A-Za-z0-9]/.test(newPwd.value),
  }))

  const score = computed(() => Object.values(criteria.value).filter(Boolean).length)

  const strengthInfo = computed(() => {
    if (!newPwd.value) return null
    if (score.value <= 1) return { label: 'Très faible', color: 'var(--color-danger)',  width: '20%' }
    if (score.value === 2) return { label: 'Faible',     color: 'var(--color-warning)', width: '45%' }
    if (score.value === 3) return { label: 'Moyen',      color: 'var(--color-warning)', width: '70%' }
    return                        { label: 'Fort',       color: 'var(--color-success)', width: '100%' }
  })

  const mismatch  = computed(() => confirmPwd.value.length > 0 && newPwd.value !== confirmPwd.value)
  const sameAsOld = computed(() => newPwd.value.length > 0 && newPwd.value === currentPwd.value)
  const canSubmit = computed(() =>
    currentPwd.value.length > 0 &&
    score.value === 4 &&
    newPwd.value === confirmPwd.value &&
    !sameAsOld.value,
  )

  function reset() {
    currentPwd.value  = ''
    newPwd.value      = ''
    confirmPwd.value  = ''
    showCurrent.value = false
    showNew.value     = false
    showConfirm.value = false
  }

  /** Enregistre le nouveau mot de passe. Renvoie true en cas de succès. */
  async function save(): Promise<boolean> {
    if (!canSubmit.value || saving.value) return false
    const user = appStore.currentUser
    if (!user) return false
    saving.value = true
    try {
      const result = await api(
        () => window.api.changePassword(Math.abs(user.id), user.type !== 'student', currentPwd.value, newPwd.value),
        'password',
      )
      if (result === null) return false
      appStore.clearMustChangePassword()
      return true
    } finally {
      saving.value = false
    }
  }

  // reactive() : les composants lisent form.newPwd sans .value et le
  // formulaire se passe tel quel en prop à PasswordFields.
  return reactive({
    currentPwd, newPwd, confirmPwd, saving, showCurrent, showNew, showConfirm,
    criteria, strengthInfo, mismatch, sameAsOld, canSubmit, reset, save,
  })
}

export type PasswordChangeForm = ReturnType<typeof usePasswordChange>
