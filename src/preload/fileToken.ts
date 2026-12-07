// ─── Jeton de fichier pour les adresses /uploads ─────────────────────────────
// Les <img src>, liens et ouvertures dans le navigateur ne portent pas
// d'en-tete Authorization : le serveur accepte a la place `?ft=<jeton de
// fichier>`, court et limite a la lecture des fichiers (voir
// server/middleware/uploadsAuth.js). Le jeton de session ne va jamais dans une
// adresse.
//
// Module sans dependance Electron : utilise par le preload et par le shim web.

export interface FileToken { token: string; expiresAt: number }

/** Renouvele 5 minutes avant expiration. */
export const FILE_TOKEN_MARGIN_MS = 5 * 60 * 1000

/** Remplace (ou ajoute) un parametre de requete, en gardant l'ancre (#size=...). */
export function withParam(url: string, key: string, value: string): string {
  const hashIdx = url.indexOf('#')
  const hash = hashIdx >= 0 ? url.slice(hashIdx) : ''
  let base = hashIdx >= 0 ? url.slice(0, hashIdx) : url
  const qIdx = base.indexOf('?')
  if (qIdx >= 0) {
    const kept = base.slice(qIdx + 1).split('&')
      .filter((part) => part && part.split('=')[0] !== key && part.split('=')[0] !== 'token')
    base = base.slice(0, qIdx) + (kept.length ? `?${kept.join('&')}` : '')
  }
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}${key}=${encodeURIComponent(value)}${hash}`
}

/** Adresse d'un fichier servi par ce serveur (absolue ou relative). */
export function makeIsServerUpload(origins: string[]): (url: string) => boolean {
  const prefixes = origins.filter(Boolean).map((o) => `${o.replace(/\/+$/, '')}/uploads/`)
  return (url: string) => url.startsWith('/uploads/') || prefixes.some((p) => url.startsWith(p))
}

export function createFileTokenCache(
  fetchToken: () => Promise<unknown>,
  isServerUpload: (url: string) => boolean,
) {
  let cached: FileToken | null = null
  let pending: Promise<FileToken | null> | null = null

  function isValid(): boolean {
    return !!cached && cached.expiresAt - Date.now() > FILE_TOKEN_MARGIN_MS
  }

  /** Jeton valide, depuis le cache ou le serveur ; null hors session. */
  function get(): Promise<FileToken | null> {
    if (isValid()) return Promise.resolve(cached)
    if (!pending) {
      pending = fetchToken()
        .then((res) => {
          const r = res as { ok?: boolean; data?: FileToken } | null
          cached = r?.ok && r.data?.token ? r.data : null
          return cached
        })
        .catch(() => null)
        .finally(() => { pending = null })
    }
    return pending
  }

  /** A appeler a chaque changement de session (connexion, deconnexion). */
  function clear(): void {
    cached = null
  }

  /**
   * Ajoute ?ft= a une adresse /uploads du serveur, depuis le cache (synchrone,
   * pour les ouvertures qui doivent rester dans le geste utilisateur). Les
   * autres adresses passent telles quelles : le jeton ne sort pas du serveur.
   */
  function sign(url: string): string {
    if (!url || !isServerUpload(url)) return url
    return signOwn(url)
  }

  /**
   * Ajoute ?ft= a une adresse de ce serveur hors /uploads, construite par
   * l'appelant lui-meme (proxy des images d'apercu de lien). Jamais une
   * adresse recue : le jeton ne doit aller qu'au serveur Cursus.
   */
  function signOwn(url: string): string {
    if (!isValid()) void get()
    return cached && cached.expiresAt > Date.now() ? withParam(url, 'ft', cached.token) : url
  }

  return { get, clear, sign, signOwn }
}

// ─── Portee d'un fichier envoye ──────────────────────────────────────────────
// Dit au serveur a quoi sert le fichier, donc qui peut le lire (voir
// server/db/models/uploads.js). Sans portee, seul son auteur le lit.
export interface UploadScope {
  kind?: 'message-attachment' | 'dm-attachment' | 'depot' | 'document' | 'signature'
  channelId?: number | null
  dmPeerId?: number | null
  travailId?: number | null
  promoId?: number | null
}

export function appendUploadScope(form: FormData, scope?: UploadScope): void {
  if (!scope) return
  for (const [key, value] of Object.entries(scope)) {
    if (value !== undefined && value !== null) form.append(key, String(value))
  }
}
