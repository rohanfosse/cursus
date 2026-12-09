/**
 * useRegistrationStatus : l'inscription libre est-elle ouverte côté serveur ?
 *
 * En production, REGISTER_ALLOWED_DOMAINS est absente pendant la bêta : le
 * serveur refuse toute inscription et les comptes sont créés par import. Sans
 * cette information, l'écran de connexion proposait « Créer un compte
 * étudiant » pour aboutir à un refus.
 *
 * Fermé par défaut : tant que la réponse n'est pas arrivée, ou si le serveur
 * ne répond pas (ou ne connaît pas encore la route), le lien reste masqué
 * plutôt que d'apparaître puis disparaître.
 */
import { ref } from 'vue'

export function useRegistrationStatus() {
  const registrationOpen = ref(false)

  async function load(): Promise<void> {
    try {
      const res = await window.api.getRegistrationStatus()
      registrationOpen.value = !!res?.ok && res.data?.registrationOpen === true
    } catch {
      registrationOpen.value = false
    }
  }

  return { registrationOpen, load }
}
