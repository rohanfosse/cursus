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
 *  1. Identifier l'URL prod (ex: /api/booking/event-types)
 *  2. Identifier le shape attendu cote frontend (Devtools + types)
 *  3. Ajouter `router.get('/booking/event-types', (_, res) => res.json({...}))`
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
// Cote prof, l'onglet Rendez-vous etait totalement vide en demo (3 listes
// renvoyaient []). On peuple avec des donnees realistes pour montrer la
// feature : 3 types de RDV (suivi, soutenance, rattrapage), une grille de
// disponibilites generee pour la semaine courante, 4 bookings deja places.
const BOOKING_EVENT_TYPES = [
  { id: 1, slug: 'suivi-individuel',  name: 'Suivi individuel',  duration_minutes: 30, color: '#0EA5E9', description: 'Point hebdomadaire projet · 30 min en visio',           is_active: 1, location: 'Teams',     created_at: new Date(Date.now() - 30 * 86400_000).toISOString() },
  { id: 2, slug: 'soutenance',        name: 'Soutenance',        duration_minutes: 60, color: '#8B5CF6', description: 'Présentation 20 min + jury (3 personnes)',              is_active: 1, location: 'Salle B204', created_at: new Date(Date.now() - 25 * 86400_000).toISOString() },
  { id: 3, slug: 'rattrapage-cctl',   name: 'Rattrapage CCTL',   duration_minutes: 45, color: '#F59E0B', description: 'Session de rattrapage pour étudiant absent',           is_active: 1, location: 'Teams',     created_at: new Date(Date.now() - 20 * 86400_000).toISOString() },
]
function genBookingAvailabilities() {
  // Genere ~12 creneaux pour les 5 prochains jours ouvres (matin + apres-midi)
  // avec un mix des 3 types. Stable au sein d'une session demo.
  const slots = []
  const days = [1, 2, 3, 4, 5]  // demain a +5 jours
  const hours = [['09:00', 30], ['10:00', 30], ['11:00', 60], ['14:00', 30], ['15:30', 45]]
  let id = 100
  for (const dOff of days) {
    const date = new Date(Date.now() + dOff * 86400_000)
    date.setHours(0, 0, 0, 0)
    for (const [hhmm, dur] of hours) {
      const [h, m] = hhmm.split(':').map(Number)
      const start = new Date(date); start.setHours(h, m, 0, 0)
      const end   = new Date(start); end.setMinutes(end.getMinutes() + dur)
      const eventTypeId = dur === 60 ? 2 : (dur === 45 ? 3 : 1)
      slots.push({
        id: id++,
        event_type_id: eventTypeId,
        start_datetime: start.toISOString(),
        end_datetime:   end.toISOString(),
        is_booked: 0,
      })
    }
  }
  return slots
}
const BOOKING_BOOKINGS = [
  { id: 5001, event_type_id: 1, event_type_name: 'Suivi individuel',  event_type_color: '#0EA5E9', student_id: 1, student_name: 'Emma Lefevre',   student_email: 'emma.lefevre@demo.cursus',   start_datetime: new Date(Date.now() + 1 * 86400_000 + 9  * 3600_000).toISOString(), end_datetime: new Date(Date.now() + 1 * 86400_000 + 9  * 3600_000 + 30 * 60_000).toISOString(), topic: 'Avancement Projet Web E4 — review architecture',     teams_url: 'https://teams.microsoft.com/l/meetup-join/demo-emma',  ics_url: null, status: 'confirmed', created_at: new Date(Date.now() - 3 * 86400_000).toISOString() },
  { id: 5002, event_type_id: 1, event_type_name: 'Suivi individuel',  event_type_color: '#0EA5E9', student_id: 2, student_name: 'Jean Dupont',    student_email: 'jean.dupont@demo.cursus',    start_datetime: new Date(Date.now() + 1 * 86400_000 + 14 * 3600_000).toISOString(), end_datetime: new Date(Date.now() + 1 * 86400_000 + 14 * 3600_000 + 30 * 60_000).toISOString(), topic: 'Question sur les rotations AVL (TP Algo)',           teams_url: 'https://teams.microsoft.com/l/meetup-join/demo-jean',  ics_url: null, status: 'confirmed', created_at: new Date(Date.now() - 2 * 86400_000).toISOString() },
  { id: 5003, event_type_id: 2, event_type_name: 'Soutenance',        event_type_color: '#8B5CF6', student_id: 3, student_name: 'Sara Bouhassoun', student_email: 'sara.bouhassoun@demo.cursus', start_datetime: new Date(Date.now() + 4 * 86400_000 + 10 * 3600_000 + 30 * 60_000).toISOString(), end_datetime: new Date(Date.now() + 4 * 86400_000 + 11 * 3600_000 + 30 * 60_000).toISOString(), topic: 'Soutenance mémoire de stage',                        teams_url: null, ics_url: null, status: 'confirmed', created_at: new Date(Date.now() - 1 * 86400_000).toISOString() },
  { id: 5004, event_type_id: 3, event_type_name: 'Rattrapage CCTL',   event_type_color: '#F59E0B', student_id: 4, student_name: 'Thomas Martin',   student_email: 'thomas.martin@demo.cursus',   start_datetime: new Date(Date.now() + 5 * 86400_000 + 14 * 3600_000).toISOString(), end_datetime: new Date(Date.now() + 5 * 86400_000 + 14 * 3600_000 + 45 * 60_000).toISOString(), topic: 'Rattrapage CCTL Algo — chapitre arbres équilibrés', teams_url: 'https://teams.microsoft.com/l/meetup-join/demo-thomas', ics_url: null, status: 'confirmed', created_at: new Date().toISOString() },
]
const BOOKING_CAMPAIGNS = [
  { id: 91, title: 'Soutenances Projet Web E4 - Janvier', token: 'demo-camp-1', event_type_id: 2, event_type_name: 'Soutenance', target: 'promo', target_id: 1, opens_at: new Date(Date.now() - 2 * 86400_000).toISOString(), closes_at: new Date(Date.now() + 7 * 86400_000).toISOString(), bookings_count: 3, slots_count: 12, status: 'open', created_at: new Date(Date.now() - 5 * 86400_000).toISOString() },
]
router.get('/booking/event-types',    (_req, res) => res.json({ ok: true, data: BOOKING_EVENT_TYPES }))
router.get('/booking/availabilities', (_req, res) => res.json({ ok: true, data: genBookingAvailabilities() }))
router.get('/booking/bookings',       (_req, res) => res.json({ ok: true, data: BOOKING_BOOKINGS }))
router.get('/booking/campaigns',      (_req, res) => res.json({ ok: true, data: BOOKING_CAMPAIGNS }))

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
// Engagement par etudiant pour la promo : metriques de participation
// (messages envoyes, devoirs rendus a temps, %).
router.get('/engagement/:promoId', (_req, res) => res.json({
  ok: true,
  data: [
    { student_id: 1, student_name: 'Emma Lefevre',     messages: 87, devoirs_on_time: 4, devoirs_late: 0, last_active_at: new Date(Date.now() -    3600_000).toISOString(), score: 92 },
    { student_id: 2, student_name: 'Jean Dupont',      messages: 64, devoirs_on_time: 4, devoirs_late: 0, last_active_at: new Date(Date.now() -  2 * 3600_000).toISOString(), score: 85 },
    { student_id: 3, student_name: 'Sara Bouhassoun',  messages: 41, devoirs_on_time: 3, devoirs_late: 1, last_active_at: new Date(Date.now() -  6 * 3600_000).toISOString(), score: 64 },
    { student_id: 4, student_name: 'Thomas Martin',    messages: 28, devoirs_on_time: 3, devoirs_late: 0, last_active_at: new Date(Date.now() - 24 * 3600_000).toISOString(), score: 58 },
    { student_id: 5, student_name: 'Lina Fernandez',   messages: 52, devoirs_on_time: 4, devoirs_late: 0, last_active_at: new Date(Date.now() -  4 * 3600_000).toISOString(), score: 78 },
    { student_id: 6, student_name: 'Lucas Bernard',    messages: 19, devoirs_on_time: 2, devoirs_late: 2, last_active_at: new Date(Date.now() - 48 * 3600_000).toISOString(), score: 38 },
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

// ── Assignments (vues avancees : gantt, rendus) ──────────────────────
// Le shim renderer attend `data: GanttRow[]` (pas `{ tasks, links }` qui
// etait une fausse hypothese de l'ancienne version : aucun consommateur
// dans src/renderer ne lit `.tasks`). Le dashboard prof faisait
// `ganttAll.value.filter(...)` -> crash quand on lui donnait un objet.
//
// On synthetise une liste GanttRow depuis demo_assignments + demo_channels
// + demo_promotions avec quelques champs derives (start_date = deadline-3j,
// depots_count = 0, students_total compte les eleves de la promo).
router.get('/assignments/gantt', (req, res) => {
  try {
    const db = getDemoDb()
    const rows = db.prepare(`
      SELECT
        a.id,
        a.title,
        a.type,
        COALESCE(c.category, a.type) AS category,
        a.is_published AS published,
        a.is_published AS is_published,
        datetime(a.deadline, '-3 days') AS start_date,
        a.deadline,
        NULL AS group_id,
        NULL AS group_name,
        NULL AS room,
        NULL AS aavs,
        1 AS requires_submission,
        c.name AS channel_name,
        c.id AS channel_id,
        p.name AS promo_name,
        p.color AS promo_color,
        p.id AS promo_id,
        0 AS depots_count,
        (SELECT COUNT(*) FROM demo_students s WHERE s.tenant_id = a.tenant_id AND s.promo_id = p.id) AS students_total
      FROM demo_assignments a
      JOIN demo_channels    c ON c.id = a.channel_id  AND c.tenant_id = a.tenant_id
      JOIN demo_promotions  p ON p.id = c.promo_id    AND p.tenant_id = a.tenant_id
      WHERE a.tenant_id = ?
      ORDER BY a.deadline ASC
    `).all(req.tenantId)
    res.json({ ok: true, data: rows })
  } catch (e) {
    // Pas un blocker en demo : on renvoie une liste vide plutot que de
    // casser le dashboard. Le warn aide le debug si la schema bouge.
    console.warn('[demo/gantt] failed:', e?.message)
    res.json({ ok: true, data: [] })
  }
})
// ── Rendus (depots des etudiants) ────────────────────────────────────
// Synthetises depuis demo_assignments (passes uniquement). Pour chaque
// devoir passe, on suppose que la majorite des etudiants ont rendu et
// genere une note pseudo-aleatoire mais stable. Le widget RecentRendus
// du dashboard prof affiche ces depots en timeline.
router.get('/assignments/rendus', (req, res) => {
  try {
    const { getSimulatedSubmissions } = require('../../services/demoBotsAlgo')
    const db = getDemoDb()
    const tenantId = req.tenantId
    // 4 derniers devoirs deja rendus + 3 a venir (deadline future) :
    // les passes ont des notes/feedback, les a-venir n'en ont pas mais
    // affichent les rendus qui arrivent au fil de la session demo.
    const pastAssigns = db.prepare(`
      SELECT a.id, a.title, a.type, a.deadline, c.id AS channel_id, c.name AS channel_name, c.promo_id
      FROM demo_assignments a JOIN demo_channels c ON c.id = a.channel_id AND c.tenant_id = a.tenant_id
      WHERE a.tenant_id = ? AND a.is_published = 1 AND a.deadline < datetime('now')
      ORDER BY a.deadline DESC
      LIMIT 4
    `).all(tenantId)
    const upcomingAssigns = db.prepare(`
      SELECT a.id, a.title, a.type, a.deadline, c.id AS channel_id, c.name AS channel_name, c.promo_id
      FROM demo_assignments a JOIN demo_channels c ON c.id = a.channel_id AND c.tenant_id = a.tenant_id
      WHERE a.tenant_id = ? AND a.is_published = 1 AND a.deadline >= datetime('now')
      ORDER BY a.deadline ASC
      LIMIT 3
    `).all(tenantId)
    const students = db.prepare(`
      SELECT id, name, promo_id, avatar_initials FROM demo_students WHERE tenant_id = ? ORDER BY id
    `).all(tenantId)
    const grades = ['A', 'A', 'B', 'B', 'B', 'C', 'C', 'D']
    const feedbacks = [
      'Très bon travail, code propre et tests complets.',
      'Solide. Quelques points à creuser sur l\'efficacité.',
      'Bon rendu, la doc reste à étoffer.',
      'Convenable, manque de tests.',
      'Fonctionne mais structure perfectible.',
    ]
    const rendus = []
    let id = 6000
    // Devoirs passes : tout le monde a rendu, notes + feedback
    for (const a of pastAssigns) {
      const promoStudents = students.filter(s => s.promo_id === a.promo_id)
      const submitters = promoStudents.slice(0, Math.max(1, Math.floor(promoStudents.length * 0.85)))
      submitters.forEach((s, i) => {
        const submittedAt = new Date(new Date(a.deadline).getTime() - (1 + i) * 3600_000)
        const note = grades[(s.id + a.id) % grades.length]
        const feedback = feedbacks[(s.id + a.id) % feedbacks.length]
        rendus.push({
          id: id++,
          travail_id: a.id,
          travail_title: a.title,
          channel_id: a.channel_id,
          channel_name: a.channel_name,
          student_id: s.id,
          student_name: s.name,
          student_initials: s.avatar_initials,
          submitted_at: submittedAt.toISOString(),
          note,
          feedback,
          file_name: `rendu-${a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${s.name.split(' ')[0].toLowerCase()}.zip`,
          file_size: 800_000 + (s.id * 17_000),
        })
      })
    }
    // Devoirs a venir : simulateur progressif (cf. getSimulatedSubmissions)
    // qui retourne les rendus tels qu'ils existeraient au temps t. Plus la
    // deadline approche et plus la session demo dure, plus de rendus
    // apparaissent. Pas de note (pas encore corrige).
    for (const a of upcomingAssigns) {
      const promoStudents = students.filter(s => s.promo_id === a.promo_id)
      const subs = getSimulatedSubmissions(tenantId, a, promoStudents)
      for (const sub of subs) {
        const s = sub.student
        rendus.push({
          id: id++,
          travail_id: a.id,
          travail_title: a.title,
          channel_id: a.channel_id,
          channel_name: a.channel_name,
          student_id: s.id,
          student_name: s.name,
          student_initials: s.avatar_initials,
          submitted_at: sub.submittedAt,
          note: null,
          feedback: null,
          file_name: `rendu-${a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${s.name.split(' ')[0].toLowerCase()}.zip`,
          file_size: 800_000 + (s.id * 17_000),
        })
      }
    }
    // Tri global : plus recents en premier (le widget affiche un fil)
    rendus.sort((x, y) => new Date(y.submitted_at).getTime() - new Date(x.submitted_at).getTime())
    res.json({ ok: true, data: rendus })
  } catch (e) {
    console.warn('[demo/rendus] failed:', e?.message)
    res.json({ ok: true, data: [] })
  }
})

// ── Groupes (equipes pour les projets en binome / trinome) ───────────
const DEMO_GROUPS = [
  { id: 1, name: 'Équipe A',  travail_id: null, promo_id: 1, color: '#6366F1', created_at: new Date(Date.now() - 30 * 86400_000).toISOString() },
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
