// ─── Portee des fichiers envoyes ─────────────────────────────────────────────
// Dit au serveur a quoi sert un fichier, donc qui peut le lire (voir
// server/db/models/uploads.js) : membres du canal, interlocuteur d'un DM,
// equipe et groupe pour un rendu, promo pour un document. Sans portee, seul
// son auteur le lit.
import type { UploadScope } from '@/types'

interface ConversationState {
  activeChannelId: number | null
  activeDmStudentId: number | null
  activeDmPeerId: number | null
  currentUser: { id: number } | null
}

/**
 * Portee d'une piece jointe dans la conversation ouverte. En DM, l'autre
 * participant : la boite si on en est l'interlocuteur, sinon l'interlocuteur.
 */
export function messageUploadScope(app: ConversationState): UploadScope | undefined {
  if (app.activeDmStudentId) {
    const me = app.currentUser?.id
    const other = me === app.activeDmPeerId ? app.activeDmStudentId : (app.activeDmPeerId ?? app.activeDmStudentId)
    return other != null && other !== me ? { kind: 'dm-attachment', dmPeerId: other } : undefined
  }
  if (app.activeChannelId) return { kind: 'message-attachment', channelId: app.activeChannelId }
  return undefined
}

/** Champs de portee pour un envoi direct en FormData (version web). */
export function appendUploadScope(form: FormData, scope?: UploadScope): void {
  if (!scope) return
  for (const [key, value] of Object.entries(scope)) {
    if (value !== undefined && value !== null) form.append(key, String(value))
  }
}
