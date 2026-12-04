/**
 * usePageviveEspace : ouvre l'espace Page vive de la promo (etape C4 du pont).
 *
 * Le serveur verifie l'appartenance a la promo puis demande a Page vive un
 * laissez-passer : une adresse a usage unique, valable 2 minutes, qui ne dit
 * pas qui l'ouvre. Il en faut donc une neuve a chaque ouverture (et a chaque
 * rechargement) ; rien n'est garde d'une fois sur l'autre.
 */
import { ref } from 'vue'
import { PAGEVIVE_URL } from '@/utils/pagevive'

export type EtatEspace = 'repos' | 'chargement' | 'pret' | 'non-reliee' | 'sans-promo' | 'erreur'

/** Avant la reponse du serveur (ou s'il ne repond pas), l'adresse du build. */
export const SITE_PAR_DEFAUT = PAGEVIVE_URL

export function usePageviveEspace() {
  const etat = ref<EtatEspace>('repos')
  const adresse = ref<string | null>(null)
  const espaceTitre = ref<string | null>(null)
  const site = ref(SITE_PAR_DEFAUT)
  const erreur = ref<string | null>(null)
  let derniere = 0

  function vider(nouvelEtat: EtatEspace) {
    etat.value = nouvelEtat
    adresse.value = null
    espaceTitre.value = null
  }

  /**
   * @param promoId promo visee par l'equipe ; ignoree pour un etudiant (le
   *   serveur prend la sienne).
   */
  async function ouvrir(promoId: number | null, estEtudiant: boolean): Promise<void> {
    if (!estEtudiant && !promoId) return vider('sans-promo')
    const n = ++derniere
    etat.value = 'chargement'
    erreur.value = null
    try {
      const res = await window.api.openPageviveEspace(estEtudiant ? null : promoId)
      // Changement de promo pendant l'attente : seule la derniere demande compte.
      if (n !== derniere) return
      if (!res?.ok) {
        erreur.value = res?.error || 'Page vive ne répond pas.'
        return vider('erreur')
      }
      site.value = res.data.site || SITE_PAR_DEFAUT
      if (!res.data.reliee) return vider('non-reliee')
      adresse.value = res.data.url
      espaceTitre.value = res.data.espaceTitre
      etat.value = 'pret'
    } catch {
      if (n !== derniere) return
      erreur.value = 'Impossible de joindre le serveur.'
      vider('erreur')
    }
  }

  return { etat, adresse, espaceTitre, site, erreur, ouvrir }
}
