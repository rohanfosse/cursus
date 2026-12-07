/**
 * usePagevivePartie : le quiz en cours dans la promo de l'etudiant (etape C5).
 *
 * Le serveur interroge Page vive toutes les 15 secondes et pousse
 * `pagevive:partie` dans la salle de la promo quand une partie commence ou
 * finit ; l'etat courant se relit au demarrage et a chaque reconnexion (un
 * evenement manque pendant une coupure ne laisse pas de banniere fantome).
 *
 * La partie se joue dans le panneau Page vive (`/jouer/<code>?integre=1`),
 * le pseudo prerempli avec le prenom. Le prenom passe dans l'ancre de
 * l'adresse : il n'atteint ni le serveur de Page vive ni ses journaux.
 *
 * Etat partage (une seule banniere, un seul abonnement).
 */
import { computed, ref } from 'vue'
import type { PagevivePartie } from '@/types'
import { PAGEVIVE_URL } from '@/utils/pagevive'

const partie = ref<PagevivePartie | null>(null)
const site = ref(PAGEVIVE_URL)
/** Codes dont l'etudiant a ferme la banniere (la partie reste dans le panneau). */
const ignorees = ref<ReadonlySet<string>>(new Set())
let desabonner: (() => void)[] = []

/** Prenom du nom affiche (« Prenom Nom »), coupe a 20 caracteres. */
export function prenomDe(nom: string | null | undefined): string {
  return (nom ?? '').trim().split(/\s+/)[0]?.slice(0, 20) ?? ''
}

/** Adresse de la partie dans le panneau : le prenom dans l'ancre, encode. */
export function adresseDeLaPartie(siteUrl: string, code: string, prenom: string): string {
  const base = `${siteUrl.replace(/\/+$/, '')}/jouer/${encodeURIComponent(code)}?integre=1`
  const p = prenom.slice(0, 20)
  return p ? `${base}#pseudo=${encodeURIComponent(p)}` : base
}

async function relire(): Promise<void> {
  try {
    const res = await window.api.getPagevivePartie()
    if (!res?.ok) return
    partie.value = res.data.partie
    site.value = res.data.site || PAGEVIVE_URL
  } catch { /* hors ligne : la prochaine reconnexion relira */ }
}

export function usePagevivePartie() {
  /** Pour un etudiant connecte ; sans effet si deja demarre. */
  function demarrer(): void {
    if (desabonner.length) return
    desabonner = [
      window.api.onPagevivePartie((data) => { partie.value = data.partie }),
      window.api.onSocketStateChange((connecte) => { if (connecte) void relire() }),
    ]
    void relire()
  }

  function arreter(): void {
    for (const f of desabonner) f()
    desabonner = []
    partie.value = null
    ignorees.value = new Set()
  }

  function ignorer(): void {
    if (partie.value) ignorees.value = new Set([...ignorees.value, partie.value.code])
  }

  /** La banniere flottante : une partie, que l'etudiant n'a pas fermee. */
  const aAnnoncer = computed(() => !!partie.value && !ignorees.value.has(partie.value.code))

  return { partie, site, aAnnoncer, demarrer, arreter, ignorer, relire }
}
