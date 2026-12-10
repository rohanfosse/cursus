// ─── Panneau Page vive : adresses permises dans le <webview> ────────────────
//
// Le seul <webview> de l'application affiche l'espace Page vive de la promo
// (views/PageviveView.vue). Le processus principal refuse d'attacher un
// <webview> vers une autre origine et renvoie au navigateur toute navigation
// qui en sortirait. Module sans dependance Electron, pour etre teste.

export const PAGEVIVE_ORIGINE = 'https://pagevive.fr'

/** Session a part : les cookies de Page vive ne se melangent pas a ceux de Cursus. */
export const PAGEVIVE_PARTITION = 'persist:pagevive'

/**
 * Cookies de la session Page vive (apps/api/src/auth/utils.ts de Page vive).
 * Un prof s'y connecte dans le panneau pour voir son espace en prof ; Cursus
 * efface cette session a sa propre deconnexion.
 */
export const COOKIES_DE_SESSION_PAGEVIVE = ['access_token', 'refresh_token'] as const

/** Le panneau a-t-il une session Page vive ? (noms des cookies de son origine) */
export function aUneSessionPagevive(nomsDeCookies: readonly string[]): boolean {
  return nomsDeCookies.some((n) => (COOKIES_DE_SESSION_PAGEVIVE as readonly string[]).includes(n))
}

/**
 * Origines permises : Page vive, plus celle de PAGEVIVE_URL en developpement
 * (application non empaquetee), pour un Page vive local.
 */
export function originesPagevive(envUrl: string | undefined, empaquetee: boolean): string[] {
  const origines = [PAGEVIVE_ORIGINE]
  if (!empaquetee && envUrl) {
    try {
      const o = new URL(envUrl).origin
      if (!origines.includes(o)) origines.push(o)
    } catch { /* PAGEVIVE_URL mal formee : Page vive seul */ }
  }
  return origines
}

export function estSurPagevive(url: string | undefined, origines: readonly string[]): boolean {
  if (!url) return false
  try {
    return origines.includes(new URL(url).origin)
  } catch {
    return false
  }
}

/** Lien a confier au navigateur du systeme (jamais file:, javascript:, etc.). */
export function estLienWeb(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

/** Ce qu'un window.open de l'interface peut confier au systeme : web ou courriel. */
export function estLienExterne(url: string): boolean {
  return estLienWeb(url) || /^mailto:/i.test(url)
}
