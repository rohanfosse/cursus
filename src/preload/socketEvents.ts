/**
 * socketEvents : registre centralise des callbacks Socket.io du preload.
 *
 * Chaque "channel" expose :
 *   - la liste des callbacks enregistres (consommee par le binder)
 *   - un helper `add()` qui retourne une fonction d'unsubscribe
 *
 * `bindSocketEvents(socket)` attache tous les listeners d'un coup quand
 * une nouvelle instance socket.io est creee (typiquement apres login).
 */
import type { Socket } from 'socket.io-client'
import type {
  MsgNewPayload, PresenceEntry, TypingPayload, PollUpdatePayload, StatusChangePayload,
  BookingNewPayload, BookingCancelledPayload,
  GradeNewPayload, SignatureUpdatePayload, DocumentNewPayload, AssignmentNewPayload,
  PagevivePartiePayload,
} from './socketTypes'

function createChannel<T>() {
  const callbacks: Array<(data: T) => void> = []
  return {
    callbacks,
    add(cb: (data: T) => void): () => void {
      callbacks.push(cb)
      return () => {
        const i = callbacks.indexOf(cb)
        if (i >= 0) callbacks.splice(i, 1)
      }
    },
    emit(data: T): void {
      callbacks.forEach((cb) => cb(data))
    },
  }
}

// ── Messages / presence / typing ───────────────────────────────────────────
export const msgNew = createChannel<MsgNewPayload>()
export const presenceUpdate = createChannel<PresenceEntry[]>()
export const statusChange   = createChannel<StatusChangePayload>()
export const typing = createChannel<TypingPayload>()
export const pollUpdate = createChannel<PollUpdatePayload>()

// ── Socket state (connected / disconnected) ────────────────────────────────
export const socketState = createChannel<boolean>()

// ── Auth expired (401 HTTP ou socket `auth:expired`) ───────────────────────
export const authExpired = createChannel<void>()

// ── Booking ────────────────────────────────────────────────────────────────
export const bookingNew       = createChannel<BookingNewPayload>()
export const bookingCancelled = createChannel<BookingCancelledPayload>()

// ── Notifications ──────────────────────────────────────────────────────────
export const gradeNew        = createChannel<GradeNewPayload>()
export const signatureUpdate = createChannel<SignatureUpdatePayload>()
export const documentNew     = createChannel<DocumentNewPayload>()
export const assignmentNew   = createChannel<AssignmentNewPayload>()

// ── Page vive ──────────────────────────────────────────────────────────────
export const pagevivePartie  = createChannel<PagevivePartiePayload>()

/**
 * Attache tous les listeners au socket. A rappeler a chaque reconnexion /
 * creation d'un nouveau Socket (le caller gere le disconnect de l'ancien).
 */
export function bindSocketEvents(socket: Socket): void {
  socket.on('msg:new',               (data: MsgNewPayload) => msgNew.emit(data))
  socket.on('msg:poll-update',       (data: PollUpdatePayload) => pollUpdate.emit(data))
  socket.on('presence:update',       (data: PresenceEntry[]) => presenceUpdate.emit(data))
  socket.on('status:change',         (data: StatusChangePayload) => statusChange.emit(data))
  socket.on('typing',                (data: TypingPayload) => typing.emit(data))

  socket.on('booking:new',           (data: BookingNewPayload) => bookingNew.emit(data))
  socket.on('booking:cancelled',     (data: BookingCancelledPayload) => bookingCancelled.emit(data))

  socket.on('grade:new',             (data: GradeNewPayload) => gradeNew.emit(data))
  socket.on('signature:update',      (data: SignatureUpdatePayload) => signatureUpdate.emit(data))
  socket.on('document:new',          (data: DocumentNewPayload) => documentNew.emit(data))
  socket.on('assignment:new',        (data: AssignmentNewPayload) => assignmentNew.emit(data))

  socket.on('pagevive:partie',       (data: PagevivePartiePayload) => pagevivePartie.emit(data))

  socket.on('connect', () => {
    if (process.env.NODE_ENV === 'development') console.log('[Socket.io] Connecte')
    socketState.emit(true)
  })
  socket.on('disconnect', () => socketState.emit(false))
  socket.on('connect_error', (err: Error) => {
    console.warn('[Socket.io] Erreur connexion:', err.message)
    socketState.emit(false)
  })

  // Le serveur disconnect quand le JWT expire ou est invalide : on emet
  // le meme channel que le flow 401 HTTP pour declencher logout cote renderer.
  socket.on('auth:expired', () => { authExpired.emit() })
}
