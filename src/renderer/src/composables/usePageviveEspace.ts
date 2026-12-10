/**
 * usePageviveEspace : ouvre l'espace Page vive de la promo (etape C4 du pont).
 *
 * Etudiant (et equipe sur le web) : le serveur verifie l'appartenance a la
 * promo puis demande a Page vive un laissez-passer, une adresse a usage
 * unique, valable 2 minutes, qui ne dit pas qui l'ouvre. Il en faut donc une
 * neuve a chaque ouverture (et a chaque rechargement) ; rien n'est garde.
 *
 * Equipe dans l'application (vue prof) : Page vive ne montre l'espace en prof
 * qu'a son proprietaire connecte, pas a un laissez-passer. Le panneau ouvre
 * donc l'espace lui-meme si sa session Page vive existe, sinon la page de
 * connexion de Page vive, qui ramene a l'espace.
 */
import { ref } from 'vue'
import { PAGEVIVE_URL } from '@/utils/pagevive'

export type EtatEspace = 'repos' | 'chargement' | 'pret' | 'non-reliee' | 'sans-promo' | 'erreur'

/** Avant la reponse du serveur (ou s'il ne repond pas), l'adresse du build. */
export const SITE_PAR_DEFAUT = PAGEVIVE_URL

/** Connexion a Page vive, puis retour a l'espace (Page vive n'accepte qu'une suite sur son site). */
export function adresseDeConnexion(site: string, espace: string): string {
  return `${site}/login?suite=${encodeURIComponent(`/espace/${espace}`)}`
}

export function usePageviveEspace() {
  const etat = ref<EtatEspace>('repos')
  const adresse = ref<string | null>(null)
  const espaceTitre = ref<string | null>(null)
  const site = ref(SITE_PAR_DEFAUT)
  const erreur = ref<string | null>(null)
  /** Vue prof : le panneau a une session Page vive. */
  const connecte = ref(false)
  let derniere = 0

  function vider(nouvelEtat: EtatEspace) {
    etat.value = nouvelEtat
    adresse.value = null
    espaceTitre.value = null
  }

  /** Debut commun : rend le numero de la demande, ou null s'il n'y a rien a demander. */
  function commencer(promoId: number | null, estEtudiant: boolean): number | null {
    if (!estEtudiant && !promoId) {
      ++derniere
      vider('sans-promo')
      return null
    }
    etat.value = 'chargement'
    erreur.value = null
    return ++derniere
  }

  function echec(n: number, message: string) {
    if (n !== derniere) return
    erreur.value = message
    vider('erreur')
  }

  /**
   * @param promoId promo visee par l'equipe ; ignoree pour un etudiant (le
   *   serveur prend la sienne).
   */
  async function ouvrir(promoId: number | null, estEtudiant: boolean): Promise<void> {
    const n = commencer(promoId, estEtudiant)
    if (n === null) return
    try {
      const res = await window.api.openPageviveEspace(estEtudiant ? null : promoId)
      // Changement de promo pendant l'attente : seule la derniere demande compte.
      if (n !== derniere) return
      if (!res?.ok) return echec(n, res?.error || 'Page vive ne répond pas.')
      site.value = res.data.site || SITE_PAR_DEFAUT
      if (!res.data.reliee) return vider('non-reliee')
      adresse.value = res.data.url
      espaceTitre.value = res.data.espaceTitre
      etat.value = 'pret'
    } catch {
      echec(n, 'Impossible de joindre le serveur.')
    }
  }

  /** Vue prof (application) : l'espace si le panneau a une session Page vive, sinon sa connexion. */
  async function ouvrirEnProf(promoId: number | null): Promise<void> {
    const n = commencer(promoId, false)
    if (n === null || promoId === null) return
    try {
      const [res, session] = await Promise.all([
        window.api.getPageviveEspaceProf(promoId),
        window.api.pageviveSession().catch(() => ({ connecte: false })),
      ])
      if (n !== derniere) return
      if (!res?.ok) return echec(n, res?.error || 'Page vive ne répond pas.')
      site.value = res.data.site || SITE_PAR_DEFAUT
      if (!res.data.reliee) return vider('non-reliee')
      connecte.value = session.connecte
      adresse.value = session.connecte ? res.data.url : adresseDeConnexion(site.value, res.data.espace)
      espaceTitre.value = res.data.espaceTitre
      etat.value = 'pret'
    } catch {
      echec(n, 'Impossible de joindre le serveur.')
    }
  }

  /** Apres une navigation du panneau : la session a pu s'ouvrir (connexion faite). */
  async function verifierSession(): Promise<void> {
    connecte.value = (await window.api.pageviveSession().catch(() => ({ connecte: false }))).connecte
  }

  return { etat, adresse, espaceTitre, site, erreur, connecte, ouvrir, ouvrirEnProf, verifierSession }
}
