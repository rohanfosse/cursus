// ─── Jeton de session et adresses des fichiers uploadés ─────────────────────
import { ref } from 'vue'
import { STORAGE_KEYS } from '@/constants'

/** Extrait le JWT token depuis la session stockée en localStorage. */
export function getAuthToken(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION)
    if (raw) return JSON.parse(raw)?.token ?? ''
  } catch { /* session corrompue */ }
  return ''
}

// ─── Adresses des fichiers /uploads ─────────────────────────────────────────
// Un <img src> ou un lien ne porte pas d'en-tete Authorization : authUrl
// ajoute `?ft=<jeton de fichier>`, court et limite a la lecture des fichiers,
// que le pont (preload Electron ou shim web) obtient du serveur et garde en
// cache. Le jeton de session ne va jamais dans une adresse, et seules les
// adresses du serveur Cursus recoivent le jeton (window.api.signFileUrl).

const RENEW_MARGIN_MS = 5 * 60 * 1000

/** Change a chaque nouveau jeton : les rendus qui appellent authUrl se refont. */
const fileTokenVersion = ref(0)
let warming: Promise<void> | null = null
let renewTimer: ReturnType<typeof setTimeout> | null = null

/** Obtient un jeton de fichier via le pont et programme son renouvellement. */
export function warmFileToken(): Promise<void> {
  if (warming) return warming
  warming = (async () => {
    try {
      const res = await window.api?.getFileToken?.()
      if (res?.ok && res.data) {
        fileTokenVersion.value++
        if (renewTimer) clearTimeout(renewTimer)
        const delay = Math.max(60_000, res.data.expiresAt - Date.now() - RENEW_MARGIN_MS + 1_000)
        renewTimer = setTimeout(() => { void warmFileToken() }, delay)
      }
    } catch { /* hors session : les adresses restent sans jeton */ }
    finally { warming = null }
  })()
  return warming
}

/** A inclure dans la cle d'un cache de rendu qui contient des adresses de fichiers. */
export function fileTokenKey(): number {
  return fileTokenVersion.value
}

export function authUrl(url: string | null | undefined): string {
  if (!url) return ''
  void fileTokenVersion.value // dependance reactive : nouveau jeton, nouveau rendu
  const signed = window.api?.signFileUrl?.(url) ?? url
  if (signed === url && url.includes('/uploads/')) void warmFileToken()
  return signed
}
