/**
 * Page vive (pagevive.fr) porte tout le contenu pedagogique : cours,
 * exercices, quiz, examens. Cursus n'en heberge aucun ; il y renvoie.
 * Cf. .claude/specs/deep-interview-pont-pagevive.md.
 */

export const PAGEVIVE_URL: string =
  (import.meta.env.VITE_PAGEVIVE_URL as string | undefined)?.replace(/\/+$/, '') || 'https://pagevive.fr'

/** URL absolue d'une page de Page vive (`path` commence par `/`). */
export function pagevivePath(path = '/'): string {
  return PAGEVIVE_URL + (path.startsWith('/') ? path : `/${path}`)
}

/** Ouvre une page de Page vive dans le navigateur. */
export function openPagevive(path = '/'): void {
  const url = pagevivePath(path)
  try {
    window.api.openExternal(url)
  } catch {
    window.open(url, '_blank', 'noopener')
  }
}

/** Une adresse est-elle sur Page vive (meme origine que `site`) ? */
export function estSurPagevive(url: string, site: string = PAGEVIVE_URL): boolean {
  try {
    const u = new URL(url)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.origin === new URL(site).origin
  } catch {
    return false
  }
}
