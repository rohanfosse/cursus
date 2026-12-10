// ─── Domaine métier ─────────────────────────────────────────────────────────

/** Portee d'un fichier envoye : dit au serveur qui peut le lire. */
export interface UploadScope {
  kind?: 'message-attachment' | 'dm-attachment' | 'depot' | 'document' | 'signature'
  channelId?: number | null
  dmPeerId?: number | null
  travailId?: number | null
  promoId?: number | null
}

export interface User {
  id: number
  name: string
  email?: string
  avatar_initials: string
  photo_data: string | null
  type: 'admin' | 'teacher' | 'ta' | 'student'
  promo_id: number | null
  promo_name: string | null
  must_change_password?: number  // 1 = doit changer, 0 = ok
  onboarding_done?: number       // 1 = onboarding termine, 0 = a faire
  // JWT issu de /api/auth/login ou /api/auth/refresh. Persiste dans
  // localStorage.SESSION pour survivre au redemarrage + etre rafraichi
  // proactivement par le timer 6h.
  token?: string
  // Mode demo (sandbox sans inscription, cf. POST /api/demo/start). Quand
  // true, l'app affiche un bandeau persistant et certaines actions sont
  // restreintes (envoi mail reel, OAuth Microsoft, etc.).
  demo?: boolean
}

export interface RubricCriterion {
  id: number
  rubric_id: number
  label: string
  max_pts: number
  weight: number
  position: number
}

export interface Rubric {
  id: number
  travail_id: number
  title: string
  criteria: RubricCriterion[]
}

export interface RubricScore {
  id?: number
  depot_id: number
  criterion_id: number
  points: number
  label?: string
  max_pts?: number
  weight?: number
  position?: number
}

export interface Promotion {
  id: number
  name: string
  color: string
}

// ─── Page vive (voir server/routes/pagevive.js) ─────────────────────────────
/** Cle de liaison d'un enseignant : son debut et sa date, jamais la cle. */
export interface PageviveCleInfo { debut: string; creeeLe: string }

export interface PagevivePromo {
  id: string
  nom: string
  archivee: boolean
  espaces: { nom: string; titre: string }[]
}

export interface PageviveLiaison {
  promoId: number
  pagevivePromoId: string
  pagevivePromoNom: string
  espace: string
  espaceTitre: string
  enseignantId: number
  enseignantNom: string | null
  creeeLe: string
}

/** Reponse du laissez-passer : adresse a usage unique (2 min) de l'espace. */
export type PageviveEspace =
  | { reliee: false; site: string }
  | { reliee: true; site: string; url: string; expireLe: string | null; espaceTitre: string }

/** Espace de la promo pour l'equipe : adresse directe, la vue prof demande une session Page vive. */
export type PageviveEspaceProf =
  | { reliee: false; site: string }
  | { reliee: true; site: string; url: string; espace: string; espaceTitre: string }

/** Quiz lance dans Page vive pour la promo (banniere « Quiz en cours »). */
export interface PagevivePartie { code: string; titre: string; depuis: string | null }

/** Une seance de quiz de la promo, agregee par Page vive (aucun pseudo). */
export interface PageviveSeance {
  date: string
  titre: string
  quizId: string | null
  participants: number
  /** Part de bonnes reponses, entre 0 et 1 ; null si Page vive ne l'a pas. */
  taux: number | null
  xp: number | null
  aRevoir: { enonce: string; taux: number | null; fausseFrequente: string | null }[]
}

/** Dernier point de la semaine de l'espace : totaux et nuages seulement. */
export interface PagevivePoint {
  titre: string
  closLe: string | null
  telephones: number | null
  meteo: { crans: string[]; totaux: number[] } | null
  nuage: { mot: string; nombre: number }[]
  duJour: { question: string; nuage: { mot: string; nombre: number }[]; options?: string[]; totaux?: number[] }[]
}

/** Onglet Page vive du tableau de bord (C6). */
export type PageviveSuivi =
  | { reliee: false; site: string }
  | {
      reliee: true
      site: string
      espace: string
      espaceTitre: string
      pagevivePromoNom: string
      seances: PageviveSeance[]
      point: PagevivePoint | null
    }

/** Chapitre, exercice ou parcours de Page vive a rattacher a un devoir (C7). */
export interface PageviveContenu {
  type: 'chapitre' | 'exercice' | 'parcours'
  titre: string
  sousTitre: string | null
  url: string
}

export interface Channel {
  id: number
  name: string
  promo_id: number
  type: 'chat' | 'annonce'
  description?: string | null
  is_private: boolean | 0 | 1
  members?: number[]
  category?: string | null
  archived?: 0 | 1 | boolean
}

export interface Message {
  id: number
  channel_id: number | null
  dm_student_id: number | null
  author_id: number
  author_name: string
  author_type: 'teacher' | 'student'
  author_initials: string
  author_photo: string | null
  content: string
  created_at: string
  reactions: string | null
  poll_votes?: string | null
  is_pinned: boolean | 0 | 1
  edited:    0 | 1 | boolean
  reply_to_id?:      number | null
  reply_to_author?:  string | null
  reply_to_preview?: string | null
}

export interface Devoir {
  id: number
  title: string
  description: string | null
  channel_id: number
  channel_name?: string
  type: 'soutenance' | 'livrable' | 'cctl' | 'etude_de_cas' | 'memoire' | 'autre'
  category: string | null
  deadline: string
  start_date: string | null
  is_published: boolean | 0 | 1
  is_graded?: boolean | 0 | 1
  assigned_to: 'all' | 'group'
  group_id: number | null
  depot_id: number | null
  group_name?: string | null
  note?: string | null
  feedback?: string | null
  room?: string | null
  aavs?: string | null
  /** Rendus attendus (membres du groupe ou élèves de la promo). */
  students_total?: number
  requires_submission?: number | 0 | 1
  promo_id?: number | null
  scheduled_publish_at?: string | null
  exam_mode?: number | 0 | 1
  starter_code?: string | null
  duration_min?: number | null
  // Devoirs de groupe v2.199 : auteur du dernier upload du depot partage.
  // null si pas de depot encore soumis ou si depot individuel ou si l'API
  // ancienne n'a pas renvoye le champ.
  depot_author_id?: number | null
  depot_author_name?: string | null
  file_name?: string | null
  link_url?: string | null
  deploy_url?: string | null
  submitted_at?: string | null
  // Chapitres et exercices Page vive rattaches au devoir (C7), dans l'ordre.
  pagevive_liens?: { nom: string; url: string }[]
}

// backward compat alias - le backend renvoie toujours Travail, on l'aliase ici
export type Travail = Devoir

export interface Depot {
  id: number
  travail_id: number
  student_id: number
  student_name: string
  student_initials?: string
  student_photo?: string | null
  type: 'file' | 'link' | 'code'
  content: string
  file_name?: string | null
  link_url?: string | null
  code_content?: string | null
  submitted_at: string | null
  note: string | null
  feedback: string | null
  late_seconds?: number | null
  travail_title?: string
  deploy_url?: string | null
}

export interface AppDocument {
  id: number
  channel_id: number | null
  promo_id: number | null
  project?: string | null
  name: string
  type: 'file' | 'link'
  content: string
  category: string | null
  description: string | null
  created_at: string
  channel_name?: string
  file_size?: number
  travail_id?: number | null
  travail_title?: string | null
}

export interface Ressource {
  id: number
  travail_id: number
  name: string
  type: 'file' | 'link'
  content: string
  category?: string
  source?: 'ressource' | 'document'
}

export interface Group {
  id: number
  name: string
  promo_id: number
}

export interface Student {
  id: number
  name: string
  email: string
  promo_id: number
  promo_name: string | null
  avatar_initials: string | null
  photo_data: string | null
}

// ─── Données Gantt / Dashboard ───────────────────────────────────────────────

export interface GanttRow {
  id:             number
  title:          string
  description:    string | null
  deadline:       string
  start_date:     string | null
  type:           string
  published:      number
  is_published:   number
  category:       string | null
  channel_id:     number
  channel_name:   string
  promo_name:     string
  promo_color:    string
  depots_count:   number
  students_total: number
  room?:          string | null
  aavs?:          string | null
  assigned_to:    string
  group_id:       number | null
  group_name?:    string | null
  depot_id:       number | null
}

export interface RenduRow extends Depot {
  travail_id:    number
  travail_title?: string
}

export interface LoginResponse {
  id: number
  name: string
  type: 'admin' | 'teacher' | 'ta' | 'student'
  avatar_initials: string
  photo_data: string | null
  promo_id: number | null
  promo_name: string | null
  must_change_password?: number
  onboarding_done?: number
  token: string
}

// ─── Payloads IPC ────────────────────────────────────────────────────────────

// ─── Widget Sizing System ────────────────────────────────────────────────────
export { type WidgetSize, type WidgetCategory, type WidgetDef, sizeToGridSpan, SIZE_LABELS } from './widgets'

// ─── Kanban ──────────────────────────────────────────────────────────────────

export interface KanbanCard {
  id: number; travail_id: number; group_id: number
  title: string; description: string
  status: 'todo' | 'doing' | 'blocked' | 'done'
  position: number; created_by: string; created_at: string
}

// ─── Calendrier ──────────────────────────────────────────────────────────────

export interface Reminder {
  id: number; promo_tag: string | null; date: string
  title: string; description: string; bloc: string | null; created_at: string
}

export interface CalendarEvent {
  id: string
  start: string
  end: string
  title: string
  color: string
  eventType: 'deadline' | 'start_date' | 'reminder' | 'outlook' | 'booking' | 'external'
  sourceId: number
  category?: string | null
  submissionStatus?: 'submitted' | 'pending' | 'late' | 'upcoming'
  /** Échéance complète (date et heure) d'un devoir : `start` n'en garde que le jour. */
  deadlineAt?: string
  /** false pour un examen ou une soutenance : rien à déposer. */
  requiresSubmission?: boolean
  depotsCount?: number
  studentsTotal?: number
  promoId?: number
  promoName?: string
  promoColor?: string
  // Outlook-specific (when eventType === 'outlook')
  outlookId?: string
  teamsJoinUrl?: string | null
  location?: string | null
  organizer?: string | null
  // Booking-specific (when eventType === 'booking')
  bookingStudentName?: string | null
  bookingTutorName?: string | null
  bookingVisioUrl?: string | null
  bookingRoom?: string | null
  bookingStatus?: string | null
  bookingEventTypeTitle?: string | null
  // External-specific (when eventType === 'external' — abonnement ICS Outlook publie)
  externalSubscriptionLabel?: string | null
  externalLocation?: string | null
  externalDescription?: string | null
  /** Enrichissement derive du summary (intervenant, kind, salle inferee). */
  externalKind?: string | null
  externalKindLabel?: string | null
  externalIntervenant?: string | null
  externalRawTitle?: string | null
  /** Vue-cal: affiche l'evenement comme barre horizontale en haut de la journee. */
  allDay?: boolean
  /** Vue-cal : l'evenement peut etre deplace par drag (reminders + deadlines prof uniquement). */
  draggable?: boolean
}

// ─── Payloads IPC ────────────────────────────────────────────────────────────

export interface SignatureRequest {
  id: number
  message_id: number
  dm_student_id: number
  file_url: string
  file_name: string
  status: 'pending' | 'signed' | 'rejected'
  rejection_reason: string | null
  signed_file_url: string | null
  signer_name: string | null
  signed_at: string | null
  created_at: string
  student_name?: string
}

export interface SendMessagePayload {
  channelId?: number | null
  dmStudentId?: number | null
  dmPeerId?: number | null
  authorName: string
  authorType: 'admin' | 'teacher' | 'ta' | 'student'
  content: string
  channelName?: string | null
  promoId?: number | null
  replyToId?:      number | null
  replyToAuthor?:  string | null
  replyToPreview?: string | null
}
