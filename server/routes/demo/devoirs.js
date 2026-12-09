/**
 * Devoirs de la demo : regles et donnees derivees partagees par les routes
 * qui en exposent (real.js et mocks.js).
 *
 * Le schema demo ne stocke ni rendus ni notes : on les synthetise ici, une
 * seule fois, pour que tous les widgets racontent la meme chose. Le tableau
 * de bord prof compare par exemple le nombre de rendus "a noter" de la carte
 * multi-promo (rendus) et celui de la tuile d'accueil (teacher-schedule) :
 * s'ils venaient de deux calculs differents, ils divergeraient.
 */
const { getDemoDb } = require('../../db/demo-connection')

// Meme regle que createTravail (server/db/models/assignments.js) : examens,
// soutenances et etudes de cas se passent en salle, sans depot de fichier.
const TYPES_SANS_DEPOT = new Set(['cctl', 'soutenance', 'etude_de_cas'])

/** 1 si le devoir attend un depot, 0 sinon (colonne requires_submission). */
function attendDepot(type) {
  return TYPES_SANS_DEPOT.has(type) ? 0 : 1
}

/**
 * Devoirs du tenant avec leur canal, leur promo et l'effectif de la promo.
 * `promoId` falsy = toutes les promos (comme getGanttData cote prod).
 */
function devoirsDemo(tenantId, promoId) {
  const rows = getDemoDb().prepare(`
    SELECT a.id, a.title, a.description, a.type, a.deadline, a.is_published,
           COALESCE(c.category, a.type) AS category,
           c.id AS channel_id, c.name AS channel_name,
           p.id AS promo_id, p.name AS promo_name, p.color AS promo_color,
           (SELECT COUNT(*) FROM demo_students s
             WHERE s.tenant_id = a.tenant_id AND s.promo_id = p.id) AS students_total
    FROM demo_assignments a
    JOIN demo_channels    c ON c.id = a.channel_id AND c.tenant_id = a.tenant_id
    JOIN demo_promotions  p ON p.id = c.promo_id   AND p.tenant_id = a.tenant_id
    WHERE a.tenant_id = ? ${promoId ? 'AND p.id = ?' : ''}
    ORDER BY a.deadline ASC
  `).all(...(promoId ? [tenantId, promoId] : [tenantId]))
  return rows.map(r => ({ ...r, requires_submission: attendDepot(r.type) }))
}

const GRADES = ['A', 'A', 'B', 'B', 'B', 'C', 'C', 'D']
const FEEDBACKS = [
  'Tres bon travail, code propre et tests complets.',
  'Solide. Quelques points a creuser sur l\'efficacite.',
  'Bon rendu, la doc reste a etoffer.',
  'Convenable, manque de tests.',
  'Fonctionne mais structure perfectible.',
]

function nomFichier(devoir, etudiant) {
  const slug = devoir.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return `rendu-${slug}-${etudiant.name.split(' ')[0].toLowerCase()}.zip`
}

/**
 * Rendus simules, plus recents en premier, au format de getAllRendus.
 *
 * - les 4 derniers devoirs passes : ~85 % de la promo a rendu, tout est note ;
 * - les 3 prochains : rendus progressifs (getSimulatedSubmissions), pas
 *   encore notes. Ce sont eux qui font le compteur "a noter".
 *
 * Seuls les devoirs qui attendent un depot ont des rendus : un CCTL ou une
 * soutenance n'en a pas, comme en prod.
 */
function rendusDemo(tenantId, promoId) {
  const { getSimulatedSubmissions } = require('../../services/demoBotsAlgo')
  const now = Date.now()
  const avecDepot = devoirsDemo(tenantId, promoId)
    .filter(a => a.is_published && a.requires_submission && a.deadline)
  const passes = avecDepot
    .filter(a => new Date(a.deadline).getTime() < now)
    .reverse()
    .slice(0, 4)
  const aVenir = avecDepot
    .filter(a => new Date(a.deadline).getTime() >= now)
    .slice(0, 3)

  const students = getDemoDb().prepare(
    'SELECT id, name, promo_id, avatar_initials FROM demo_students WHERE tenant_id = ? ORDER BY id'
  ).all(tenantId)

  const rendus = []
  let id = 6000
  const pousser = (a, s, submittedAt, note, feedback) => rendus.push({
    id: id++,
    travail_id: a.id,
    travail_title: a.title,
    category: a.category,
    deadline: a.deadline,
    channel_id: a.channel_id,
    channel_name: a.channel_name,
    promo_name: a.promo_name,
    promo_color: a.promo_color,
    student_id: s.id,
    student_name: s.name,
    student_initials: s.avatar_initials,
    avatar_initials: s.avatar_initials,
    submitted_at: submittedAt,
    note,
    feedback,
    file_name: nomFichier(a, s),
    file_size: 800_000 + (s.id * 17_000),
  })

  for (const a of passes) {
    const promoStudents = students.filter(s => s.promo_id === a.promo_id)
    const submitters = promoStudents.slice(0, Math.max(1, Math.floor(promoStudents.length * 0.85)))
    submitters.forEach((s, i) => {
      const submittedAt = new Date(new Date(a.deadline).getTime() - (1 + i) * 3600_000).toISOString()
      pousser(a, s, submittedAt, GRADES[(s.id + a.id) % GRADES.length], FEEDBACKS[(s.id + a.id) % FEEDBACKS.length])
    })
  }
  for (const a of aVenir) {
    const promoStudents = students.filter(s => s.promo_id === a.promo_id)
    for (const sub of getSimulatedSubmissions(tenantId, a, promoStudents)) {
      pousser(a, sub.student, sub.submittedAt, null, null)
    }
  }

  rendus.sort((x, y) => new Date(y.submitted_at).getTime() - new Date(x.submitted_at).getTime())
  return rendus
}

/** Lignes de la frise (GanttRow), avec le vrai nombre de rendus simules. */
function ganttDemo(tenantId, promoId) {
  const parDevoir = new Map()
  const nonNotes = new Map()
  for (const r of rendusDemo(tenantId, promoId)) {
    parDevoir.set(r.travail_id, (parDevoir.get(r.travail_id) ?? 0) + 1)
    if (r.note == null) nonNotes.set(r.travail_id, (nonNotes.get(r.travail_id) ?? 0) + 1)
  }
  return devoirsDemo(tenantId, promoId).map(a => ({
    id: a.id,
    title: a.title,
    type: a.type,
    category: a.category,
    published: a.is_published,
    is_published: a.is_published,
    // Pas de date de debut en demo : en inventer une fait apparaitre dans
    // l'agenda un evenement "debut" que personne n'a cree.
    start_date: null,
    deadline: a.deadline,
    group_id: null,
    group_name: null,
    room: null,
    aavs: null,
    requires_submission: a.requires_submission,
    channel_name: a.channel_name,
    channel_id: a.channel_id,
    promo_name: a.promo_name,
    promo_color: a.promo_color,
    promo_id: a.promo_id,
    depots_count: parDevoir.get(a.id) ?? 0,
    ungraded_count: nonNotes.get(a.id) ?? 0,
    students_total: a.students_total,
  }))
}

/** Equivalent demo de getTeacherSchedule : { aNoter, jalons, brouillons, urgents }. */
function echeancierDemo(tenantId) {
  const now = Date.now()
  const DAY = 86_400_000
  const dans = (a, jours) => {
    const t = new Date(a.deadline).getTime()
    return t >= now && t <= now + jours * DAY
  }
  const gantt = ganttDemo(tenantId)
  const aNoter = rendusDemo(tenantId)
    .filter(r => r.note == null)
    .sort((x, y) => new Date(x.submitted_at).getTime() - new Date(y.submitted_at).getTime())
    .map(r => ({
      depot_id: r.id, file_name: r.file_name, submitted_at: r.submitted_at,
      student_name: r.student_name, avatar_initials: r.avatar_initials,
      travail_id: r.travail_id, travail_title: r.travail_title,
      deadline: r.deadline, category: r.category,
      channel_name: r.channel_name, promo_name: r.promo_name, promo_color: r.promo_color,
    }))
  return {
    aNoter,
    jalons: gantt.filter(a => a.published && !a.requires_submission && dans(a, 30)),
    brouillons: gantt.filter(a => !a.published),
    urgents: gantt.filter(a => a.published && ['livrable', 'etude_de_cas', 'memoire', 'autre'].includes(a.type) && dans(a, 7)),
  }
}

module.exports = { attendDepot, devoirsDemo, rendusDemo, ganttDemo, echeancierDemo }
