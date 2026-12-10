/**
 * Endpoints fictifs de la demo : retournent des donnees hardcoded ou
 * vides pour les features prod non couvertes par le seed (booking,
 * documents avances, kanban, signatures, etc.).
 *
 * Le shim web (src/web/api-shim.ts) reroute /api/* -> /api/demo/* quand
 * le token est `demo-`. Sans ces handlers, les fetchs des pages
 * Booking/Documents/etc. tomberaient dans le wildcard generique
 * et rendraient l'app vide.
 *
 * Distinction avec real.js : ici les payloads ne dependent pas du
 * tenant_id — meme reponse pour tous les visiteurs. Si un endpoint doit
 * lire / ecrire les tables demo_*, il appartient a real.js.
 *
 * ──────────────────────────────────────────────────────────────────────
 *  Comment ajouter un nouveau mock ?
 * ──────────────────────────────────────────────────────────────────────
 *  1. Identifier l'URL prod (ex: /api/bookings/event-types)
 *  2. Identifier le shape attendu cote frontend (Devtools + types)
 *  3. Ajouter `router.get('/bookings/event-types', (_, res) => res.json({...}))`
 *     dans la section thematique correspondante
 *  4. Si le shape doit ressembler a la realite, regarder
 *     server/db/models/<feature>.js pour les colonnes effectives
 *  5. Tester en mode demo : ouvrir la page concernee, verifier l'UI
 *
 *  Si l'utilisateur DOIT pouvoir ecrire (POST/PATCH/DELETE), reflechir
 *  d'abord a si c'est un vrai usage demo (creation de message OK,
 *  changement de mot de passe NON). Le wildcard final refuse tout
 *  POST/PATCH/DELETE non-explicite.
 */
const router = require('express').Router()
const { getDemoDb } = require('../../db/demo-connection')

// ── Booking ──────────────────────────────────────────────────────────
// Les routes et les champs suivent ceux du vrai serveur (routes/bookings/*,
// models/bookings.js, models/campaigns.js) : le front appelle
// /api/bookings/..., que l'api-shim reecrit en /api/demo/bookings/...
// Tout est recalcule a chaque requete : la semaine courante et la suivante
// sont remplies quel que soit le jour de la visite (jours ouvres seulement).
const BOOKING_TEACHER = 'Prof. Lemaire'
const isoAgo = (days) => new Date(Date.now() - days * 86400_000).toISOString()

/** Jour `dow` (1 = lundi ... 5 = vendredi) de la semaine courante + weekOffset. */
function weekDay(weekOffset, dow, hh = 0, mm = 0) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + weekOffset * 7 + (dow - 1))
  d.setHours(hh, mm, 0, 0)
  return d
}
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const BOOKING_EVENT_TYPES = [
  { id: 1, teacher_id: -1, title: 'Suivi de projet',  slug: 'suivi-de-projet',  description: 'Point d’avancement sur le projet en cours.',            duration_minutes: 30, buffer_minutes: 5,  color: '#1D5FD1', fallback_visio_url: null, is_active: 1, is_public: 0, use_jitsi: 0, timezone: 'Europe/Paris', created_at: isoAgo(40) },
  { id: 2, teacher_id: -1, title: 'Soutenance',       slug: 'soutenance',       description: 'Présentation de 20 min suivie des questions du jury.', duration_minutes: 45, buffer_minutes: 15, color: '#0F7B4F', fallback_visio_url: null, is_active: 1, is_public: 0, use_jitsi: 0, timezone: 'Europe/Paris', created_at: isoAgo(30) },
  { id: 3, teacher_id: -1, title: 'Rattrapage CCTL',  slug: 'rattrapage-cctl',  description: 'Pour les étudiants absents au contrôle.',              duration_minutes: 60, buffer_minutes: 0,  color: '#5F6673', fallback_visio_url: null, is_active: 1, is_public: 0, use_jitsi: 0, timezone: 'Europe/Paris', created_at: isoAgo(20) },
]

// Plages hebdomadaires (1 = lundi ... 5 = vendredi), comme booking_availability_rules.
const BOOKING_AVAILABILITY = [
  { id: 11, teacher_id: -1, day_of_week: 1, start_time: '14:00', end_time: '17:00', is_active: 1 },
  { id: 12, teacher_id: -1, day_of_week: 2, start_time: '09:00', end_time: '12:00', is_active: 1 },
  { id: 13, teacher_id: -1, day_of_week: 4, start_time: '09:00', end_time: '12:00', is_active: 1 },
  { id: 14, teacher_id: -1, day_of_week: 4, start_time: '14:00', end_time: '16:00', is_active: 1 },
]

/** Meme transformation que GET /my-bookings du vrai serveur. */
function toMyBooking(bk) {
  const start = new Date(bk.start_datetime)
  const end   = new Date(bk.end_datetime)
  const pad = (n) => String(n).padStart(2, '0')
  const time = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:00`
  return {
    ...bk,
    date: ymd(start),
    start_time: time(start),
    end_time: time(end),
    event_type_title: bk.event_title,
    visio_url: bk.teams_join_url || null,
    teacher_name: bk.teacher_name || null,
    room: bk.room || null,
  }
}

function demoBookingRows() {
  const et = (id) => BOOKING_EVENT_TYPES.find(e => e.id === id)
  const row = (id, typeId, student, email, start, room, campaignId = null) => {
    const t = et(typeId)
    const end = new Date(start.getTime() + t.duration_minutes * 60_000)
    return {
      id, event_type_id: typeId, student_id: null, teacher_id: -1,
      tutor_name: null, tutor_email: null,
      start_datetime: start.toISOString(), end_datetime: end.toISOString(),
      teams_join_url: null, status: 'confirmed', created_at: isoAgo(3),
      campaign_id: campaignId, room,
      event_title: t.title, event_type_color: t.color,
      student_name: student, student_email: email,
    }
  }
  return [
    row(5005, 1, 'Camille Robert',  'camille.robert@demo.cursus',  weekDay(0, 1, 10, 0),  'Bureau 2.14'),
    row(5002, 1, 'Jean Durand',     'jean.durand@demo.cursus',     weekDay(0, 2, 14, 0),  'Bureau 2.14'),
    row(5004, 3, 'Hugo Petit',      'hugo.petit@demo.cursus',      weekDay(0, 4, 14, 0),  'Salle B112'),
    row(5003, 1, 'Lucas Bernard',   'lucas.bernard@demo.cursus',   weekDay(0, 5, 9, 30),  'Bureau 2.14'),
    row(5006, 2, 'Sara Bouhassoun', 'sara.bouhassoun@demo.cursus', weekDay(1, 1, 9, 0),   'Salle B204', 91),
    row(5007, 2, 'Mehdi Chaouki',   'mehdi.chaouki@demo.cursus',   weekDay(1, 1, 10, 0),  'Salle B204', 91),
    row(5001, 1, 'Emma Lefevre',    'emma.lefevre@demo.cursus',    weekDay(1, 2, 9, 30),  'Bureau 2.14'),
    row(5008, 2, 'Alice Martin',    'alice.martin@demo.cursus',    weekDay(1, 4, 9, 0),   'Salle B204', 91),
  ].sort((x, y) => x.start_datetime.localeCompare(y.start_datetime))
}

const CAMPAIGN_LICENCE = ['Alice Martin', 'Antoine Roux', 'Camille Robert', 'Clara Vincent', 'Emma Lefevre', 'Hugo Petit', 'Ibrahim Diallo', 'Ines Moreau', 'Jean Durand', 'Lea Rousseau', 'Mehdi Chaouki', 'Sara Bouhassoun']
const CAMPAIGN_MASTER = ['Adrien Lambert', 'Chloe Marchand', 'Romain Carpentier']

function demoCampaigns() {
  const booked = new Map(demoBookingRows().filter(b => b.campaign_id === 91).map(b => [b.student_name, b]))
  const email = (n) => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@demo.cursus'
  const invite = (campaignId, name, i, sent) => {
    const b = booked.get(name)
    return {
      id: campaignId * 100 + i, token: `demo-${campaignId}-${i}`,
      invited_at: sent ? isoAgo(2) : null, last_reminded_at: null,
      booking_id: b ? b.id : null, created_at: isoAgo(3),
      student_id: 1000 + i, student_name: name, student_email: email(name),
      start_datetime: b ? b.start_datetime : null, end_datetime: b ? b.end_datetime : null,
      tutor_name: null, tutor_email: null, booking_status: b ? 'confirmed' : null,
      teams_join_url: null, cancel_token: null,
    }
  }
  const soutenances = CAMPAIGN_LICENCE.map((n, i) => invite(91, n, i, true))
  const miStage = CAMPAIGN_MASTER.map((n, i) => invite(92, n, i, false))
  return [
    {
      id: 92, teacher_id: -1, event_type_id: null, title: 'Points de mi-stage (Master)',
      description: 'Un point de 30 min avec chaque étudiant en stage.', duration_minutes: 30, buffer_minutes: 5,
      color: '#1D5FD1', start_date: ymd(weekDay(2, 1)), end_date: ymd(weekDay(3, 5)),
      hebdo_rules: [{ dayOfWeek: 2, startTime: '14:00', endTime: '17:00' }], excluded_dates: [],
      promo_id: 2, with_tutor: 1, notify_email: 1, use_jitsi: 0, fallback_visio_url: null,
      timezone: 'Europe/Paris', status: 'draft', launched_at: null, created_at: isoAgo(1),
      location: 'Teams', agenda: null, documents: null,
      invite_count: miStage.length, booked_count: 0, invites: miStage,
    },
    {
      id: 91, teacher_id: -1, event_type_id: 2, title: 'Soutenances Projet Web E4',
      description: 'Choisissez votre créneau de soutenance.', duration_minutes: 45, buffer_minutes: 15,
      color: '#0F7B4F', start_date: ymd(weekDay(1, 1)), end_date: ymd(weekDay(1, 5)),
      hebdo_rules: [{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }, { dayOfWeek: 4, startTime: '09:00', endTime: '12:00' }],
      excluded_dates: [], promo_id: 1, with_tutor: 0, notify_email: 1, use_jitsi: 0, fallback_visio_url: null,
      timezone: 'Europe/Paris', status: 'active', launched_at: isoAgo(2), created_at: isoAgo(4),
      location: 'Salle B204', agenda: null, documents: null,
      invite_count: soutenances.length, booked_count: soutenances.filter(i => i.booking_id).length, invites: soutenances,
    },
  ]
}

router.get('/bookings/event-types',  (_req, res) => res.json({ ok: true, data: BOOKING_EVENT_TYPES }))
router.get('/bookings/availability', (_req, res) => res.json({ ok: true, data: BOOKING_AVAILABILITY }))
router.get('/bookings/campaigns',    (_req, res) => res.json({ ok: true, data: demoCampaigns() }))
// Pas de page publique en demo : on n'affiche pas « Copier mon lien ».
router.get('/bookings/me/public-link', (_req, res) => res.json({ ok: true, data: { slug: null, publicUrl: null } }))
router.get('/bookings/my-bookings', (req, res) => {
  const u = req.demoUser
  let rows = demoBookingRows()
  if (u && u.type === 'student') {
    // Cote etudiant : ses propres RDV, avec le nom du prof (titre du bloc agenda).
    rows = rows.filter(b => b.student_name === u.name)
    if (!rows.length) rows = demoBookingRows().filter(b => b.id === 5001)
    rows = rows.map(b => ({ ...b, student_id: u.id, student_name: u.name, teacher_name: BOOKING_TEACHER }))
  }
  const from = req.query.from && !isNaN(Date.parse(req.query.from)) ? req.query.from : null
  const to   = req.query.to   && !isNaN(Date.parse(req.query.to))   ? req.query.to   : null
  if (from) rows = rows.filter(b => b.end_datetime > from)
  if (to)   rows = rows.filter(b => b.start_datetime < to)
  res.json({ ok: true, data: rows.map(toMyBooking) })
})

// ── Documents ────────────────────────────────────────────────────────
// Le visiteur qui ouvre le panneau Documents d'un canal doit voir un mini
// catalogue : sinon il pense que la feature est vide. On renvoie des docs
// fictifs avec types varies (PDF/DOCX/XLSX/lien externe/notebook) — la
// liste est partagee entre tous les canaux pour rester simple.
const DEMO_DOCUMENTS = (channelId, promoId) => {
  const day = (n) => new Date(Date.now() - n * 86400_000).toISOString()
  return [
    { id: 1001, channel_id: channelId, promo_id: promoId, category: 'Cours',     type: 'pdf',      name: 'Cours - Tri rapide.pdf',     path_or_url: 'https://example.com/cours-tri.pdf',     content: 'https://example.com/cours-tri.pdf',     description: '12 pages - complexité et implémentations',    file_size: 2_413_120, travail_id: null, travail_title: null, created_at: day(20) },
    { id: 1002, channel_id: channelId, promo_id: promoId, category: 'Cours',     type: 'pdf',      name: 'Cours - Arbres AVL.pdf',      path_or_url: 'https://example.com/cours-avl.pdf',     content: 'https://example.com/cours-avl.pdf',     description: '8 pages - rotations et invariant d\'équilibre',  file_size: 1_184_320, travail_id: null, travail_title: null, created_at: day(15) },
    { id: 1003, channel_id: channelId, promo_id: promoId, category: 'TP',        type: 'docx',     name: 'Sujet TP - Routage.docx',     path_or_url: 'https://example.com/tp-routage.docx',  content: 'https://example.com/tp-routage.docx',  description: 'Sujet du TP4 - 3 pages',                       file_size:   181_248, travail_id: null, travail_title: null, created_at: day(10) },
    { id: 1004, channel_id: channelId, promo_id: promoId, category: 'TP',        type: 'xlsx',     name: 'Notes - Algo S1.xlsx',        path_or_url: 'https://example.com/notes-s1.xlsx',    content: 'https://example.com/notes-s1.xlsx',    description: 'Relevé des notes du semestre 1',              file_size:    96_768, travail_id: null, travail_title: null, created_at: day(8) },
    { id: 1005, channel_id: channelId, promo_id: promoId, category: 'Externe',   type: 'link',     name: 'GitHub - Projet Web E4',       path_or_url: 'https://github.com/cursus-demo/projet-web-e4', content: 'https://github.com/cursus-demo/projet-web-e4', description: 'Repo template avec CI déjà configurée',       file_size: null,      travail_id: null, travail_title: null, created_at: day(5) },
    { id: 1006, channel_id: channelId, promo_id: promoId, category: 'Externe',   type: 'link',     name: 'Visualiseur AVL interactif',   path_or_url: 'https://www.cs.usfca.edu/~galles/visualization/AVLtree.html', content: 'https://www.cs.usfca.edu/~galles/visualization/AVLtree.html', description: 'Outil web pour voir les rotations en direct', file_size: null, travail_id: null, travail_title: null, created_at: day(4) },
    { id: 1007, channel_id: channelId, promo_id: promoId, category: 'Ressource', type: 'notebook', name: 'main_test.ipynb',              path_or_url: 'https://example.com/notebook.ipynb',   content: 'https://example.com/notebook.ipynb',   description: 'Tests interactifs Python pour le tri',        file_size:    62_464, travail_id: null, travail_title: null, created_at: day(2) },
  ]
}
router.get('/documents/channel/:id', (req, res) => {
  res.json({ ok: true, data: DEMO_DOCUMENTS(Number(req.params.id), null) })
})
router.get('/documents/promo/:promoId', (req, res) => {
  res.json({ ok: true, data: DEMO_DOCUMENTS(null, Number(req.params.promoId)) })
})
// /documents/project est appele par DocumentsView (page complete des
// documents d'une promo). Sans donnees, le visiteur voit "aucun document"
// et pense que la feature est cassee. On re-utilise DEMO_DOCUMENTS.
router.get('/documents/project', (req, res) => {
  const promoId = req.query.promoId ? Number(req.query.promoId) : null
  res.json({ ok: true, data: DEMO_DOCUMENTS(null, promoId) })
})
router.get('/documents/search', (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim()
  if (!q) return res.json({ ok: true, data: [] })
  const all = DEMO_DOCUMENTS(null, null)
  res.json({ ok: true, data: all.filter(d => d.name.toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q)) })
})

// Bookmarks : routes deplacees dans interactive.js (etat persistant per
// tenant pour que add/remove fasse effet pendant la session demo).

// ── DMs : conversations directes pre-remplies ───────────────────────
// Pour montrer la feature "messages directs" en demo, on genere une
// conversation realiste avec chaque interlocuteur. Le studentId 0 ou -1
// = prof Lemaire (id negatif pour distinguer). Les messages sont alternes
// entre l'utilisateur courant et l'autre, avec timestamps recents.
function genDmConversation(otherId, otherName) {
  const minAgo = (n) => new Date(Date.now() - n * 60_000).toISOString()
  // Conversation differente selon l'interlocuteur
  if (otherId < 0) {
    // DM avec prof Lemaire : suivi pedagogique
    return [
      { id: 4001, channel_id: null, dm_partner_id: otherId, author_id: otherId,  author_name: otherName,        is_self: 0, content: 'Salut Emma, où tu en es sur le module d\'auth du Projet Web ?', is_pinned: 0, created_at: minAgo(620) },
      { id: 4002, channel_id: null, dm_partner_id: otherId, author_id: 0,        author_name: 'Vous',           is_self: 1, content: 'Le JWT est en place, je termine le refresh token ce soir.',     is_pinned: 0, created_at: minAgo(615) },
      { id: 4003, channel_id: null, dm_partner_id: otherId, author_id: otherId,  author_name: otherName,        is_self: 0, content: 'Top. Push sur feat/auth-module quand tu peux, je review demain matin.', is_pinned: 0, created_at: minAgo(610) },
      { id: 4004, channel_id: null, dm_partner_id: otherId, author_id: 0,        author_name: 'Vous',           is_self: 1, content: 'Ça marche, merci !',                                              is_pinned: 0, created_at: minAgo(608) },
      { id: 4005, channel_id: null, dm_partner_id: otherId, author_id: otherId,  author_name: otherName,        is_self: 0, content: 'Au passage, ton TP3 était excellent. A. Continue comme ça.',     is_pinned: 0, created_at: minAgo(120) },
    ]
  }
  if (otherId === 1 || otherId === 2) {
    // DM avec un binome / camarade : entraide TP
    return [
      { id: 4101 + otherId * 10, channel_id: null, dm_partner_id: otherId, author_id: otherId, author_name: otherName, is_self: 0, content: 'Tu as commencé le TP4 AVL ?',                          is_pinned: 0, created_at: minAgo(180) },
      { id: 4102 + otherId * 10, channel_id: null, dm_partner_id: otherId, author_id: 0,        author_name: 'Vous',     is_self: 1, content: 'Oui, je bloque sur la rotation double. Tu veux qu\'on regarde ensemble ?', is_pinned: 0, created_at: minAgo(175) },
      { id: 4103 + otherId * 10, channel_id: null, dm_partner_id: otherId, author_id: otherId, author_name: otherName, is_self: 0, content: 'Carrément. On se voit à 16h en bibli ?',                is_pinned: 0, created_at: minAgo(170) },
      { id: 4104 + otherId * 10, channel_id: null, dm_partner_id: otherId, author_id: 0,        author_name: 'Vous',     is_self: 1, content: 'Deal.',                                                 is_pinned: 0, created_at: minAgo(168) },
    ]
  }
  // DM par defaut : echange court
  return [
    { id: 4200 + otherId, channel_id: null, dm_partner_id: otherId, author_id: otherId, author_name: otherName, is_self: 0, content: 'Tu sais où trouver le sujet du TP ?',           is_pinned: 0, created_at: minAgo(60) },
    { id: 4201 + otherId, channel_id: null, dm_partner_id: otherId, author_id: 0,        author_name: 'Vous',     is_self: 1, content: 'Dans #annonces, l\'épinglé avec le PDF.',       is_pinned: 0, created_at: minAgo(55) },
    { id: 4202 + otherId, channel_id: null, dm_partner_id: otherId, author_id: otherId, author_name: otherName, is_self: 0, content: 'Trouve, merci !',                                is_pinned: 0, created_at: minAgo(50) },
  ]
}
router.get('/messages/dm/:studentId/page', (req, res) => {
  const sid = Number(req.params.studentId)
  let name = `Étudiant ${sid}`
  try {
    const row = getDemoDb().prepare(
      `SELECT name FROM demo_students WHERE id = ? AND tenant_id = ?`
    ).get(sid, req.tenantId)
    if (row?.name) name = row.name
  } catch { /* fallback */ }
  if (sid < 0) name = 'Prof. Lemaire'

  // Union de la conversation factice (historique) + des messages REELS
  // postes par le visiteur en demo (POST /api/demo/messages avec
  // dmStudentId). Sans ca le visiteur envoie un DM mais ne le voit pas
  // a l'ecran : silencieux + frustrant.
  const fake = genDmConversation(sid, name)
  let real = []
  try {
    const u = req.demoUser
    if (u) {
      // Combine :
      //  - messages sortants : visiteur -> peer (dm_student_id=sid, author=u)
      //  - messages entrants : peer    -> visiteur (dm_student_id=u.id, author=sid)
      // C'est ainsi que les DMs des bots (cf. sendWelcomeDm + bots futurs)
      // remontent dans la conversation que le visiteur ouvre.
      real = getDemoDb().prepare(
        `SELECT id, dm_student_id, author_id, author_name, author_initials,
                content, is_pinned, created_at
         FROM demo_messages
         WHERE tenant_id = ?
           AND channel_id IS NULL
           AND (
                (dm_student_id = ? AND author_id = ?)
             OR (dm_student_id = ? AND author_id = ?)
           )
         ORDER BY datetime(created_at) ASC`
      ).all(req.tenantId, sid, u.id, u.id, sid).map(r => {
        const isSelf = r.author_id === u.id
        return {
          id: 50000 + r.id,
          channel_id: null,
          dm_partner_id: sid,
          author_id: r.author_id,
          author_name: isSelf ? 'Vous' : r.author_name,
          is_self: isSelf ? 1 : 0,
          content: r.content,
          is_pinned: r.is_pinned ? 1 : 0,
          created_at: r.created_at,
        }
      })
    }
  } catch { /* on retombe sur le fake seul */ }
  // Tri chronologique : factice puis real.
  const all = [...fake, ...real].sort((a, b) =>
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  res.json({ ok: true, data: all })
})
// Recents DM contacts pour le widget "Conversations directes" du dashboard
// Recent DM contacts : route deplacee dans real.js pour pouvoir requeter
// les ids reels du tenant (etaient hardcodes 1, 2 — invalides en demo
// puisque les ids sont auto-increment SQLite, pas 1..N par tenant).
// Fichiers partages en DM : synthetises avec des partner_id du tenant pour
// que cliquer sur le fichier ouvre le bon DM (avant : ids hardcodes 1, 2
// invalides). Renvoie liste vide si pas de student dans le tenant.
router.get('/messages/dm-files', (req, res) => {
  const db = getDemoDb()
  const teacher = db.prepare(`SELECT id, name FROM demo_teachers WHERE tenant_id = ?`).get(req.tenantId)
  const students = db.prepare(
    `SELECT id, name FROM demo_students WHERE tenant_id = ? ORDER BY id LIMIT 2`
  ).all(req.tenantId)
  const day = (n) => new Date(Date.now() - n * 86400_000).toISOString()
  const data = []
  if (teacher) {
    data.push({
      id: 7001, partner_id: -teacher.id, partner_name: teacher.name,
      file_name: 'Sujet TP4 AVL.pdf', file_url: 'https://example.com/tp4-avl.pdf',
      file_size: 412_000, mime_type: 'application/pdf', shared_at: day(3),
    })
  }
  if (students[0]) {
    data.push({
      id: 7002, partner_id: students[0].id, partner_name: students[0].name,
      file_name: 'maquette-projet.fig', file_url: 'https://example.com/maquette.fig',
      file_size: 1_240_000, mime_type: 'application/octet-stream', shared_at: day(2),
    })
    data.push({
      id: 7003, partner_id: students[0].id, partner_name: students[0].name,
      file_name: 'archi-decision.md', file_url: 'https://example.com/archi.md',
      file_size: 8_400, mime_type: 'text/markdown', shared_at: new Date(Date.now() - 18 * 3600_000).toISOString(),
    })
  }
  res.json({ ok: true, data })
})
// /messages/reactions deplace dans interactive.js (ecriture reelle vers
// demo_messages.reactions, pas un no-op silencieux).

// ── Recherche : LIKE simple sur les messages du seed (pas de FTS) ───
// Le visiteur qui tape "auth" ou "AVL" doit voir des resultats coherents
// avec ce qu'il vient de lire dans les canaux. Limite a 20 hits.
function searchDemoMessages(req, q) {
  if (!q || q.length < 2) return []
  try {
    const rows = getDemoDb().prepare(`
      SELECT m.id, m.channel_id, m.author_name, m.author_initials, m.content, m.created_at,
             c.name AS channel_name
      FROM demo_messages m JOIN demo_channels c ON c.id = m.channel_id AND c.tenant_id = m.tenant_id
      WHERE m.tenant_id = ? AND LOWER(m.content) LIKE LOWER(?)
      ORDER BY m.created_at DESC
      LIMIT 20
    `).all(req.tenantId, `%${q}%`)
    return rows.map(r => ({
      id: r.id, channel_id: r.channel_id, channel_name: r.channel_name,
      author_name: r.author_name, author_initials: r.author_initials,
      content: r.content, created_at: r.created_at,
      // Highlight basique : encadre le terme dans <mark>...</mark>
      preview: r.content.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>').slice(0, 200),
    }))
  } catch { return [] }
}
router.get('/messages/search', (req, res) => {
  const q = String(req.query.q || '').trim()
  res.json({ ok: true, data: searchDemoMessages(req, q) })
})
router.post('/messages/search-all', (req, res) => {
  const q = String(req.body?.q || '').trim()
  res.json({ ok: true, data: searchDemoMessages(req, q) })
})

// ── Kanban (cartes de tache pour un projet d'equipe) ─────────────────
// Affiche dans le panneau Kanban d'un travail (modal "Suivi"). 3 colonnes
// implicites par status : todo, doing, done. Avatar des assignes rendu
// cote front depuis student_initials.
router.get('/kanban/travaux/:travailId/groups/:groupId', (req, res) => {
  const tid = Number(req.params.travailId)
  const gid = Number(req.params.groupId)
  // 6 cartes simulees pour le Projet Web E4 - Equipe B (Jean + Thomas)
  res.json({
    ok: true,
    data: [
      { id: 1, travail_id: tid, group_id: gid, title: 'Setup repo + CI',         description: 'Init Vite + GitHub Actions. Premier deploy Render.',     status: 'done',  position: 0, assignee_id: 2, assignee_name: 'Jean Dupont',   assignee_initials: 'JD', due_date: null, created_at: new Date(Date.now() - 14 * 86400_000).toISOString() },
      { id: 2, travail_id: tid, group_id: gid, title: 'Maquette Figma',          description: 'Login + dashboard + page projet. Mobile first.',         status: 'done',  position: 1, assignee_id: 4, assignee_name: 'Thomas Martin', assignee_initials: 'TM', due_date: null, created_at: new Date(Date.now() - 12 * 86400_000).toISOString() },
      { id: 3, travail_id: tid, group_id: gid, title: 'Auth JWT + bcrypt',       description: 'Endpoints /login + /me, middleware verify, hash bcrypt.', status: 'doing', position: 0, assignee_id: 2, assignee_name: 'Jean Dupont',   assignee_initials: 'JD', due_date: new Date(Date.now() + 2 * 86400_000).toISOString(), created_at: new Date(Date.now() - 7 * 86400_000).toISOString() },
      { id: 4, travail_id: tid, group_id: gid, title: 'CRUD utilisateurs',       description: 'API REST + UI admin. Validation côté serveur.',          status: 'doing', position: 1, assignee_id: 4, assignee_name: 'Thomas Martin', assignee_initials: 'TM', due_date: new Date(Date.now() + 3 * 86400_000).toISOString(), created_at: new Date(Date.now() - 5 * 86400_000).toISOString() },
      { id: 5, travail_id: tid, group_id: gid, title: 'Tests E2E Playwright',    description: 'Couvrir login + parcours utilisateur principal.',         status: 'todo',  position: 0, assignee_id: 4, assignee_name: 'Thomas Martin', assignee_initials: 'TM', due_date: new Date(Date.now() + 5 * 86400_000).toISOString(), created_at: new Date(Date.now() - 2 * 86400_000).toISOString() },
      { id: 6, travail_id: tid, group_id: gid, title: 'Déploiement prod',        description: 'Render + custom domain + HTTPS Let\'s Encrypt.',         status: 'todo',  position: 1, assignee_id: 2, assignee_name: 'Jean Dupont',   assignee_initials: 'JD', due_date: new Date(Date.now() + 6 * 86400_000).toISOString(), created_at: new Date(Date.now() - 1 * 86400_000).toISOString() },
    ],
  })
})

// ── Calendar ─────────────────────────────────────────────────────────
router.get('/calendar/feed-token', (_req, res) =>
  res.json({ ok: true, data: { token: null } }),
)

// ── Reminders / rappels prof ─────────────────────────────────────────
// Liste des rappels personnels du prof : echeances + tags promo + statut.
// Affiches dans le widget RappelsCard du dashboard prof.
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10)
router.get('/admin/rappels', (_req, res) => res.json({
  ok: true,
  data: [
    { id: 1, promo_tag: 'L3 INFO',  date: day(-3), title: 'Corriger TP3 Tri rapide',         description: 'Reste 8 rendus à noter. Barème : 30/30 algo + 20/20 tests.', bloc: 'Algorithmique', done: 1 },
    { id: 2, promo_tag: 'L3 INFO',  date: day(0),  title: 'Récap quiz Spark complexité',     description: 'Faire un point en cours sur les questions <50% de bonnes réponses.', bloc: 'Algorithmique', done: 0 },
    { id: 3, promo_tag: 'L3 INFO',  date: day(2),  title: 'Lancer la campagne soutenances',  description: 'Ouvrir le lien de booking pour les soutenances Projet Web E4.',     bloc: 'Projet Web', done: 0 },
    { id: 4, promo_tag: 'L3 INFO',  date: day(5),  title: 'Préparer le sujet TP4 AVL',       description: 'Finaliser le sujet, générer les tests automatises CI.',              bloc: 'Algorithmique', done: 0 },
    { id: 5, promo_tag: 'L2 INFO',  date: day(7),  title: 'Réunion responsable promo L2',    description: 'Bilan mi-semestre + ajustement planning.',                          bloc: null, done: 0 },
    { id: 6, promo_tag: 'L3 INFO',  date: day(14), title: 'Jury Soutenances Projet Web',     description: 'Inviter les 2 intervenants externes (M. Durand, Mme Lopez).',       bloc: 'Projet Web', done: 0 },
  ],
}))
router.get('/admin/feedback/mine', (_req, res) => res.json({ ok: true, data: [] }))

// Teacher notes : annotations privees du prof sur des etudiants.
// Affichees dans le panneau lateral d'un etudiant (StudentTimelineModal).
router.get('/teacher-notes/student/:id', (req, res) => {
  const sid = Number(req.params.id)
  // Genere 2-3 notes pseudo-deterministes selon student id
  const notes = []
  if (sid % 3 !== 0) {
    notes.push({ id: sid * 10 + 1, student_id: sid, author_name: 'Prof. Lemaire', content: 'Élève sérieux et régulier. Bonne participation en TD.',                  created_at: new Date(Date.now() - 30 * 86400_000).toISOString() })
    notes.push({ id: sid * 10 + 2, student_id: sid, author_name: 'Prof. Lemaire', content: 'A renforcé sa rigueur sur les tests unitaires depuis le TP2.',          created_at: new Date(Date.now() - 14 * 86400_000).toISOString() })
  }
  if (sid % 2 === 0) {
    notes.push({ id: sid * 10 + 3, student_id: sid, author_name: 'Prof. Martin',  content: 'A pris du retard sur le rendu du Projet Web - relance envoyée.',       created_at: new Date(Date.now() -  3 * 86400_000).toISOString() })
  }
  res.json({ ok: true, data: notes })
})
router.get('/teacher-notes/promo/:id', (_req, res) => res.json({
  ok: true,
  data: [
    { id: 11, student_id: 1, student_name: 'Emma Lefevre',     author_name: 'Prof. Lemaire', content: 'Excellente review du code de son binôme. Niveau Lead Dev.', created_at: new Date(Date.now() - 5 * 86400_000).toISOString() },
    { id: 12, student_id: 2, student_name: 'Jean Dupont',      author_name: 'Prof. Lemaire', content: 'Très à l\'aise sur les structures de données. Bon esprit critique.', created_at: new Date(Date.now() - 10 * 86400_000).toISOString() },
    { id: 13, student_id: 3, student_name: 'Sara Bouhassoun',  author_name: 'Prof. Martin',  content: 'Bloqué sur les bases de l\'OO. Prévoir un point individuel.', created_at: new Date(Date.now() - 2 * 86400_000).toISOString() },
  ],
}))
router.get('/teacher-notes/promo/:id/summary', (_req, res) => res.json({
  ok: true,
  data: [
    { student_id: 1, student_name: 'Emma Lefevre',     notes_count: 3, last_note_at: new Date(Date.now() - 5 * 86400_000).toISOString() },
    { student_id: 2, student_name: 'Jean Dupont',      notes_count: 2, last_note_at: new Date(Date.now() - 10 * 86400_000).toISOString() },
    { student_id: 3, student_name: 'Sara Bouhassoun',  notes_count: 1, last_note_at: new Date(Date.now() - 2 * 86400_000).toISOString() },
    { student_id: 4, student_name: 'Thomas Martin',    notes_count: 1, last_note_at: new Date(Date.now() - 18 * 86400_000).toISOString() },
  ],
}))

// ── Engagement / scheduled ───────────────────────────────────────────
// Engagement par etudiant pour la promo, meme forme que la vraie route
// (server/db/models/engagement.js > computeEngagementScores) : sinon l'onglet
// Engagement n'affiche ni noms, ni rendus, ni etudiants a risque. Scores
// calcules avec la meme formule sur 5 devoirs, tries par score decroissant.
const ilYA = (heures) => new Date(Date.now() - heures * 3600_000).toISOString()
router.get('/engagement/:promoId', (_req, res) => res.json({
  ok: true,
  data: [
    { studentId: 1, name: 'Emma Lefevre',    score: 91, messages: 12, onTime: 5, late: 0, missing: 0, totalDevoirs: 5, submitted: 5, lastActivity: ilYA(1),       atRisk: false },
    { studentId: 2, name: 'Jean Dupont',     score: 80, messages: 10, onTime: 4, late: 1, missing: 0, totalDevoirs: 5, submitted: 5, lastActivity: ilYA(2),       atRisk: false },
    { studentId: 5, name: 'Lina Fernandez',  score: 66, messages:  8, onTime: 4, late: 0, missing: 1, totalDevoirs: 5, submitted: 4, lastActivity: ilYA(4),       atRisk: false },
    { studentId: 3, name: 'Sara Bouhassoun', score: 54, messages:  6, onTime: 3, late: 1, missing: 1, totalDevoirs: 5, submitted: 4, lastActivity: ilYA(6),       atRisk: false },
    { studentId: 4, name: 'Thomas Martin',   score: 40, messages:  4, onTime: 3, late: 0, missing: 2, totalDevoirs: 5, submitted: 3, lastActivity: ilYA(24),      atRisk: false },
    { studentId: 6, name: 'Lucas Bernard',   score: 11, messages:  3, onTime: 1, late: 2, missing: 2, totalDevoirs: 5, submitted: 3, lastActivity: ilYA(9 * 24),  atRisk: true },
  ],
}))
// Messages programmes : 2 messages prepares pour envoi differe
router.get('/scheduled', (_req, res) => res.json({
  ok: true,
  data: [
    { id: 1, channel_id: 1, channel_name: 'annonces',   content: 'Pensez à pousser votre code avant 17h vendredi pour le rendu Projet Web E4.', send_at: new Date(Date.now() + 2 * 86400_000 +  9 * 3600_000).toISOString(), status: 'pending' },
    { id: 2, channel_id: 2, channel_name: 'algo',       content: 'Le corrigé du TP3 Tri rapide est disponible dans Documents.',                  send_at: new Date(Date.now() + 4 * 86400_000 + 14 * 3600_000).toISOString(), status: 'pending' },
  ],
}))

// ── Assignments (vues avancees : gantt, rendus, echeancier prof) ─────
// Les trois routes partagent les rendus simules de ./devoirs.js : le
// compteur "a noter" de la carte multi-promo (rendus) et celui de la tuile
// d'accueil (teacher-schedule) doivent tomber sur le meme nombre.
// Le shim renderer attend `data: GanttRow[]` pour la frise.
const { devoirsDemo, ganttDemo, rendusDemo, echeancierDemo } = require('./devoirs')

const promoDemandee = (req) => Number(req.query.promoId) || null

router.get('/assignments/gantt', (req, res) => {
  try {
    res.json({ ok: true, data: ganttDemo(req.tenantId, promoDemandee(req)) })
  } catch (e) {
    // Pas un blocker en demo : on renvoie une liste vide plutot que de
    // casser le dashboard. Le warn aide le debug si la schema bouge.
    console.warn('[demo/gantt] failed:', e?.message)
    res.json({ ok: true, data: [] })
  }
})

router.get('/assignments/rendus', (req, res) => {
  try {
    res.json({ ok: true, data: rendusDemo(req.tenantId, promoDemandee(req)) })
  } catch (e) {
    console.warn('[demo/rendus] failed:', e?.message)
    res.json({ ok: true, data: [] })
  }
})

router.get('/assignments/teacher-schedule', (req, res) => {
  try {
    res.json({ ok: true, data: echeancierDemo(req.tenantId) })
  } catch (e) {
    console.warn('[demo/teacher-schedule] failed:', e?.message)
    res.json({ ok: true, data: { aNoter: [], jalons: [], brouillons: [], urgents: [] } })
  }
})

// ── Détail d'un devoir et ses rendus ─────────────────────────────────
// « Corriger » sur l'accueil enseignant ouvre la fenêtre du devoir : sans
// ces deux routes, elle tombait sur le repli générique (« Invalid Date »,
// aucun rendu). Mêmes formes que getTravailById et getDepots en prod.
router.get('/assignments/:id(\\d+)', (req, res) => {
  const id = Number(req.params.id)
  const a = devoirsDemo(req.tenantId).find(d => d.id === id)
  if (!a) return res.status(404).json({ ok: false, error: 'Devoir introuvable.' })
  res.json({
    ok: true,
    data: {
      id: a.id, title: a.title, description: a.description,
      type: a.type, category: a.category, deadline: a.deadline,
      start_date: null, room: null, aavs: null, group_id: null,
      published: a.is_published, is_published: a.is_published,
      requires_submission: a.requires_submission,
      channel_id: a.channel_id, channel_name: a.channel_name,
      promo_id: a.promo_id, students_total: a.students_total,
    },
  })
})

router.get('/depots', (req, res) => {
  const travailId = Number(req.query.travailId)
  if (!travailId) return res.json({ ok: true, data: [] })
  const data = rendusDemo(req.tenantId)
    .filter(r => r.travail_id === travailId)
    .map(r => ({
      id: r.id, travail_id: r.travail_id,
      student_id: r.student_id, student_name: r.student_name,
      avatar_initials: r.avatar_initials,
      file_name: r.file_name, file_path: '', link_url: null, deploy_url: null,
      submitted_at: r.submitted_at, note: r.note, feedback: r.feedback,
      late_seconds: Math.max(0, Math.floor((new Date(r.submitted_at) - new Date(r.deadline)) / 1000)),
    }))
  res.json({ ok: true, data })
})

// ── Groupes (equipes pour les projets en binome / trinome) ───────────
const DEMO_GROUPS = [
  { id: 1, name: 'Équipe A',  travail_id: null, promo_id: 1, color: '#1D5FD1', created_at: new Date(Date.now() - 30 * 86400_000).toISOString() },
  { id: 2, name: 'Équipe B',  travail_id: null, promo_id: 1, color: '#059669', created_at: new Date(Date.now() - 30 * 86400_000).toISOString() },
  { id: 3, name: 'Équipe C',  travail_id: null, promo_id: 1, color: '#F59E0B', created_at: new Date(Date.now() - 30 * 86400_000).toISOString() },
]
const DEMO_GROUP_MEMBERS = {
  1: [
    { group_id: 1, student_id: 1, student_name: 'Emma Lefevre',    avatar_initials: 'EL', role: 'leader' },
    { group_id: 1, student_id: 5, student_name: 'Lina Fernandez',  avatar_initials: 'LF', role: 'member' },
  ],
  2: [
    { group_id: 2, student_id: 2, student_name: 'Jean Dupont',     avatar_initials: 'JD', role: 'leader' },
    { group_id: 2, student_id: 4, student_name: 'Thomas Martin',   avatar_initials: 'TM', role: 'member' },
  ],
  3: [
    { group_id: 3, student_id: 3, student_name: 'Sara Bouhassoun', avatar_initials: 'SB', role: 'leader' },
    { group_id: 3, student_id: 6, student_name: 'Lucas Bernard',   avatar_initials: 'LB', role: 'member' },
  ],
}
router.get('/groups',             (_req, res) => res.json({ ok: true, data: DEMO_GROUPS }))
router.get('/groups/:id/members', (req,  res) => res.json({ ok: true, data: DEMO_GROUP_MEMBERS[Number(req.params.id)] ?? [] }))

// ── Channels archives (panneau "Restaurer un canal") ─────────────────
router.get('/promotions/:id/channels/archived', (_req, res) => res.json({ ok: true, data: [] }))

// ── TypeRace (mini-jeu) ──────────────────────────────────────────────
// `myStats` retourne un objet structure (allTime/today/week/history) — le
// wildcard `[]` ferait crasher WidgetTypeRace qui fait `stats.week.bestScore`.
router.get('/typerace/leaderboard', (_req, res) => res.json({
  ok: true,
  data: [
    { rank: 1, userId: 1,  name: 'Sara Bouhassoun', bestScore: 142, bestWpm: 78 },
    { rank: 2, userId: 2,  name: 'Lucas Bernard',   bestScore: 128, bestWpm: 71 },
    { rank: 3, userId: 3,  name: 'Mehdi Chaouki',   bestScore: 117, bestWpm: 65 },
  ],
}))
router.get('/typerace/me', (_req, res) => res.json({
  ok: true,
  data: {
    allTime: { plays: 4, bestScore: 92 },
    today:   { plays: 1 },
    week:    { bestScore: 92 },
    history: [{ wpm: 48 }, { wpm: 52 }, { wpm: 55 }, { wpm: 51 }, { wpm: 58 }, { wpm: 62 }, { wpm: 60 }],
  },
}))

// ── Jeux arcade (snake, space_invaders, tetris...) ───────────────────
// Meme forme que getGameUserStats : le wildcard `[]` faisait lever
// `stats.week.bestScore` dans chaque carte du hub /jeux (un toast par jeu).
// Le classement reste vide (wildcard) : aucune partie jouee en demo.
router.get('/games/:gameId/me', (_req, res) => res.json({
  ok: true,
  data: {
    allTime: { plays: 0, bestScore: 0, avgScore: 0 },
    today:   { bestScore: 0, plays: 0 },
    week:    { bestScore: 0 },
    history: [],
  },
}))

// ── Modules (admin opt-in/out) ───────────────────────────────────────
// Retourne tous les modules actives par defaut pour que le visiteur voie
// toute l'app (Games...). C'est un Record<string, boolean>,
// pas un array — le wildcard renverrait [] et useModules.loadModules
// ferait `m in []` qui retourne false -> defaults preservees, OK en
// pratique mais on documente le shape pour eviter une regression.
router.get('/modules', (_req, res) => res.json({
  ok: true,
  data: { kanban: true, frise: true, signatures: true, games: true },
}))

// ── Signatures ───────────────────────────────────────────────────────
router.get('/signatures',               (_req, res) => res.json({ ok: true, data: [] }))
router.get('/signatures/pending-count', (_req, res) => res.json({ ok: true, data: { count: 0 } }))

// ──────────────────────────────────────────────────────────────────────
//  Fallback global : tout endpoint non explicitement defini retourne un
//  payload "vide" pour les GET et un refus 403 pour les ecritures.
//
//  En NODE_ENV=test ou si DEMO_STRICT=1, on log a INFO et retourne 501
//  Not Implemented pour rendre les trous visibles (sinon une route
//  manquante ressemble juste a "feature vide" cote front).
// ──────────────────────────────────────────────────────────────────────
const DEMO_STRICT = () => process.env.DEMO_STRICT === '1'

router.use((req, res) => {
  const isWrite = req.method !== 'GET' && req.method !== 'HEAD'

  // Log toutes les wildcard hits — utile pour reperer les nouvelles
  // routes prod qui meritent un mock dedie. console.warn plutot que
  // console.info pour qu'elles remontent dans les analyses CI.
  console.warn(`[demo] fallback hit: ${req.method} ${req.originalUrl || req.path}`)

  if (DEMO_STRICT()) {
    return res.status(501).json({
      ok: false,
      error: `Route démo non implémentée : ${req.method} ${req.path}. Ajouter un mock dans server/routes/demo/mocks.js.`,
      _demoFallback: true,
    })
  }

  if (isWrite) {
    return res.status(403).json({
      ok: false,
      error: 'Cette action n\'est pas disponible en mode démo. Créez un compte pour la débloquer.',
      _demoFallback: true,
    })
  }
  return res.json({ ok: true, data: [], _demoFallback: true })
})

module.exports = router
