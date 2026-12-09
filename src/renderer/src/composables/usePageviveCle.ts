/**
 * usePageviveCle : cle de liaison Page vive de l'enseignant (etape C3 du pont).
 *
 * L'enseignant cree la cle dans Page vive (Reglages, Enseignement, Cursus) et
 * la colle ici ; le serveur la verifie aupres de Page vive puis la garde
 * chiffree. Le client n'en revoit jamais que le debut.
 *
 * Etat partage (module) entre Reglages > Integrations et les cartes de promo :
 * une cle ajoutee ou retiree se voit partout sans recharger.
 */
import { ref } from 'vue'
import { useToast } from '@/composables/useToast'
import type { PageviveCleInfo } from '@/types'

const cle = ref<PageviveCleInfo | null>(null)
const chargee = ref(false)
const enCours = ref(false)
/** Incremente quand la cle change : les cartes de promo rechargent leur liaison. */
const version = ref(0)

export function usePageviveCle() {
  const { showToast } = useToast()

  async function refresh(): Promise<void> {
    try {
      const res = await window.api.getPageviveCle()
      if (res?.ok) {
        cle.value = res.data.cle
        chargee.value = true
      }
    } catch { /* hors ligne : l'etat reste celui d'avant */ }
  }

  /** Rend true si la cle est acceptee par Page vive et enregistree. */
  async function enregistrer(valeur: string): Promise<boolean> {
    enCours.value = true
    try {
      const res = await window.api.setPageviveCle(valeur.trim())
      if (!res?.ok) {
        showToast(res?.error || 'Clé refusée.', 'error')
        return false
      }
      cle.value = res.data.cle
      version.value++
      const n = res.data.liaisonsRetirees
      showToast(
        n > 0
          ? `Clé enregistrée. ${n} promo${n > 1 ? 's' : ''} déliée${n > 1 ? 's' : ''} : ${n > 1 ? 'leurs espaces ne sont' : 'son espace n\'est'} pas dans ce compte Page vive.`
          : 'Clé Page vive enregistrée.',
        n > 0 ? 'info' : 'success',
      )
      return true
    } catch {
      showToast('Impossible de joindre le serveur.', 'error')
      return false
    } finally {
      enCours.value = false
    }
  }

  async function retirer(): Promise<void> {
    enCours.value = true
    try {
      const res = await window.api.deletePageviveCle()
      if (!res?.ok) {
        showToast(res?.error || 'Erreur', 'error')
        return
      }
      cle.value = null
      version.value++
      const n = res.data.liaisonsRetirees
      showToast(n > 0 ? `Clé retirée, ${n} promo${n > 1 ? 's' : ''} déliée${n > 1 ? 's' : ''}.` : 'Clé retirée.', 'success')
    } catch {
      showToast('Impossible de joindre le serveur.', 'error')
    } finally {
      enCours.value = false
    }
  }

  return { cle, chargee, enCours, version, refresh, enregistrer, retirer }
}
