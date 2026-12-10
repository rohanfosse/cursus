/**
 * Téléphone : même seuil que les règles CSS « mobile » de l'application
 * (barre d'onglets en bas, en-têtes compacts).
 */
export const PHONE_QUERY = '(max-width: 768px)'

export function isPhoneViewport(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia(PHONE_QUERY).matches
  } catch {
    return false
  }
}
