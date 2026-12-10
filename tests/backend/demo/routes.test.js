/**
 * Tests des routes /api/demo/* (server/routes/demo/).
 *
 * Couvre :
 *  - POST /start cree une session valide (token + currentUser)
 *  - Le token demo est requis sur les routes post-/start
 *  - GET /promotions, /channels, /messages/channel/:id retournent
 *    les donnees du tenant uniquement (isolation)
 *  - POST /messages persiste avec le bon author_name
 *  - POST /end purge les donnees du tenant
 *  - Le wildcard fallback retourne []/403 selon la methode
 */
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'

const request = require('supertest')
const express = require('express')

// Construit une mini app Express qui mount uniquement les routes demo.
// Pas besoin de spinner tout server/index.js — on isole le SUT.
function buildApp() {
  const app = express()
  app.use(express.json())
  // demo middleware lit `req.app.get('jwtSecret')` — meme convention que prod
  app.set('jwtSecret', process.env.JWT_SECRET)
  app.use('/api/demo', require('../../../server/routes/demo'))
  return app
}

describe('POST /api/demo/start', () => {
  const app = buildApp()

  it('cree une session etudiante avec un token + currentUser', async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'student' })
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.token).toMatch(/^demo-/)
    expect(res.body.data.currentUser).toMatchObject({
      type: 'student',
      demo: true,
      promo_name: 'Licence Informatique L3',
    })
    expect(res.body.data.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('cree une session prof avec id negatif', async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'teacher' })
    expect(res.status).toBe(200)
    expect(res.body.data.currentUser.type).toBe('teacher')
    expect(res.body.data.currentUser.id).toBeLessThan(0)
  })

  it('role invalide tombe sur student par defaut (pas d\'erreur)', async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'admin' })
    expect(res.status).toBe(200)
    expect(res.body.data.currentUser.type).toBe('student')
  })

  it('role manquant tombe sur student par defaut', async () => {
    const res = await request(app).post('/api/demo/start').send({})
    expect(res.status).toBe(200)
    expect(res.body.data.currentUser.type).toBe('student')
  })
})

describe('Routes authentifiees (post-demoMode)', () => {
  const app = buildApp()
  let token
  let currentUser

  beforeAll(async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'student' })
    token = res.body.data.token
    currentUser = res.body.data.currentUser
  })

  it('refuse l\'acces sans Authorization Bearer', async () => {
    const res = await request(app).get('/api/demo/promotions')
    expect(res.status).toBe(401)
    expect(res.body.ok).toBe(false)
  })

  it('refuse un token mal forme (sans prefixe demo-)', async () => {
    const res = await request(app)
      .get('/api/demo/promotions')
      .set('Authorization', 'Bearer not-a-demo-token')
    expect(res.status).toBe(401)
  })

  it('GET /promotions retourne les 2 promos seedees', async () => {
    const res = await request(app)
      .get('/api/demo/promotions')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(2)
    expect(res.body.data[0].name).toBe('Licence Informatique L3')
  })

  it('GET /promotions/:id/channels retourne les 4 canaux', async () => {
    const res = await request(app)
      .get(`/api/demo/promotions/${currentUser.promo_id}/channels`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(4)
    const names = res.body.data.map(c => c.name)
    expect(names).toContain('developpement-web')
    expect(names).toContain('algorithmique')
  })

  it('GET /messages/channel/:id/page retourne les messages avec reactions JSON', async () => {
    // Pioche le 1er channel pour eviter de hardcoder l'id
    const ch = await request(app)
      .get(`/api/demo/promotions/${currentUser.promo_id}/channels`)
      .set('Authorization', `Bearer ${token}`)
    const channelId = ch.body.data[0].id

    const res = await request(app)
      .get(`/api/demo/messages/channel/${channelId}/page`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    // v2.268 : data est un Message[] direct (matche le shape prod via wrap()
    // dans server/routes/messages.js, et le shim front qui fait page.slice()).
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.length).toBeGreaterThan(0)
    // Au moins un message a des reactions JSON valides
    const withReactions = res.body.data.filter(m => m.reactions)
    expect(withReactions.length).toBeGreaterThan(0)
    expect(() => JSON.parse(withReactions[0].reactions)).not.toThrow()
  })

  it('GET /messages/pinned/:channelId retourne les messages epingles', async () => {
    const ch = await request(app)
      .get(`/api/demo/promotions/${currentUser.promo_id}/channels`)
      .set('Authorization', `Bearer ${token}`)
    // Test sur tous les channels — au moins un doit avoir un message epingle
    let totalPinned = 0
    for (const channel of ch.body.data) {
      const res = await request(app)
        .get(`/api/demo/messages/pinned/${channel.id}`)
        .set('Authorization', `Bearer ${token}`)
      expect(res.status).toBe(200)
      totalPinned += res.body.data.length
    }
    expect(totalPinned).toBeGreaterThanOrEqual(3)
  })

  it('POST /messages persiste avec author_name = currentUser.name', async () => {
    const ch = await request(app)
      .get(`/api/demo/promotions/${currentUser.promo_id}/channels`)
      .set('Authorization', `Bearer ${token}`)
    const channelId = ch.body.data[0].id

    const post = await request(app)
      .post('/api/demo/messages')
      .set('Authorization', `Bearer ${token}`)
      .send({ channelId, content: 'Test message from demo' })
    expect(post.status).toBe(200)
    expect(post.body.data.author_name).toBe(currentUser.name)
    expect(post.body.data.content).toBe('Test message from demo')

    // Le message apparait dans la liste
    const list = await request(app)
      .get(`/api/demo/messages/channel/${channelId}/page`)
      .set('Authorization', `Bearer ${token}`)
    expect(list.body.data.some(m => m.id === post.body.data.id)).toBe(true)
  })

  it('POST /messages refuse content vide ou trop long', async () => {
    const empty = await request(app)
      .post('/api/demo/messages')
      .set('Authorization', `Bearer ${token}`)
      .send({ channelId: 1, content: '' })
    expect(empty.status).toBe(400)

    const huge = await request(app)
      .post('/api/demo/messages')
      .set('Authorization', `Bearer ${token}`)
      .send({ channelId: 1, content: 'x'.repeat(10_001) })
    expect(huge.status).toBe(400)
  })

  it('GET /presence retourne online[] + typing facultatif', async () => {
    const res = await request(app)
      .get('/api/demo/presence')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.online)).toBe(true)
    expect(res.body.data.online.length).toBeGreaterThan(0)
    // typing peut etre null ou un objet
    if (res.body.data.typing !== null) {
      expect(res.body.data.typing).toMatchObject({
        channelId: expect.any(Number),
        userName: expect.any(String),
      })
    }
  })

  it('GET /status retourne les compteurs du tenant', async () => {
    const res = await request(app)
      .get('/api/demo/status')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.counts.channels).toBe(4)
    expect(res.body.data.counts.messages).toBeGreaterThan(0)
    // v2.268 : seed enrichi (passes + futurs) -> 8 devoirs.
    expect(res.body.data.counts.assignments).toBe(8)
  })

  it('GET /assignments retourne le seed complet (passes + futurs)', async () => {
    const res = await request(app)
      .get('/api/demo/assignments')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(8)
  })

  it('GET /students/:id/assignments retourne le shape Devoir avec notes pour les passes', async () => {
    const res = await request(app)
      .get(`/api/demo/students/${currentUser.id}/assignments`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.length).toBe(8)
    const past = res.body.data.filter(d => d.note != null)
    const upcoming = res.body.data.filter(d => d.note == null)
    expect(past.length).toBeGreaterThan(0)
    expect(upcoming.length).toBeGreaterThan(0)
    // Devoirs passes : depot_id non-null + submitted_at present
    for (const d of past) {
      expect(d.depot_id).not.toBeNull()
      expect(d.submitted_at).not.toBeNull()
      expect(d.note).toMatch(/^[A-D]$/)
    }
    // Devoirs futurs : pas de depot
    for (const d of upcoming) {
      expect(d.depot_id).toBeNull()
    }
  })
})

describe('Wildcard fallback (mocks.js)', () => {
  const app = buildApp()
  let token

  beforeAll(async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'student' })
    token = res.body.data.token
  })

  it('GET inconnu retourne ok+[]+_demoFallback', async () => {
    const res = await request(app)
      .get('/api/demo/this-route-does-not-exist-yet')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, data: [], _demoFallback: true })
  })

  it('POST inconnu retourne 403+_demoFallback (pas de write fantome)', async () => {
    const res = await request(app)
      .post('/api/demo/another-fake-write')
      .set('Authorization', `Bearer ${token}`)
      .send({ x: 1 })
    expect(res.status).toBe(403)
    expect(res.body._demoFallback).toBe(true)
  })

  it('GET /documents/channel/:id retourne >= 5 documents fictifs', async () => {
    const res = await request(app)
      .get('/api/demo/documents/channel/1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThanOrEqual(5)
    expect(res.body.data[0]).toHaveProperty('name')
    expect(res.body.data[0]).toHaveProperty('type')
  })

  it('GET /engagement/:promoId a la forme de la vraie route (TabEngagement)', async () => {
    const res = await request(app)
      .get('/api/demo/engagement/1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    const rows = res.body.data
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      expect(Object.keys(r).sort()).toEqual([
        'atRisk', 'lastActivity', 'late', 'messages', 'missing', 'name',
        'onTime', 'score', 'studentId', 'submitted', 'totalDevoirs',
      ])
      expect(r.atRisk).toBe(r.score < 30)
    }
    expect(rows.some((r) => r.atRisk)).toBe(true)
    const scores = rows.map((r) => r.score)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
  })

  it('GET /games/:gameId/me renvoie des stats structurees (cartes du hub /jeux)', async () => {
    const res = await request(app)
      .get('/api/demo/games/snake/me')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.week.bestScore).toBe(0)
    expect(res.body.data.allTime.plays).toBe(0)
  })

  it('DEMO_STRICT=1 fait que le wildcard renvoie 501', async () => {
    process.env.DEMO_STRICT = '1'
    try {
      const res = await request(app)
        .get('/api/demo/totally-unknown-route')
        .set('Authorization', `Bearer ${token}`)
      expect(res.status).toBe(501)
      expect(res.body._demoFallback).toBe(true)
    } finally {
      delete process.env.DEMO_STRICT
    }
  })
})

describe('POST /api/demo/end', () => {
  it('purge les donnees du tenant et invalide les requetes ulterieures', async () => {
    const app = buildApp()
    const start = await request(app).post('/api/demo/start').send({ role: 'student' })
    const token = start.body.data.token

    // Avant : status counts > 0
    const before = await request(app)
      .get('/api/demo/status')
      .set('Authorization', `Bearer ${token}`)
    expect(before.body.data.counts.messages).toBeGreaterThan(0)

    // /end purge
    const end = await request(app)
      .post('/api/demo/end')
      .set('Authorization', `Bearer ${token}`)
    expect(end.status).toBe(200)

    // Apres : la session est purgee, le middleware demoMode renvoie 401
    const after = await request(app)
      .get('/api/demo/status')
      .set('Authorization', `Bearer ${token}`)
    expect(after.status).toBe(401)
  })
})

// Les routes de reservation doivent suivre celles du vrai serveur : le front
// appelle /api/bookings/... (au pluriel). Avant, les mocks etaient servis sous
// /booking/... et la page Rendez-vous de la demo restait vide.
describe('Rendez-vous (mocks.js, memes routes que routes/bookings)', () => {
  const app = buildApp()
  let teacherToken, studentToken, studentName

  beforeAll(async () => {
    const t = await request(app).post('/api/demo/start').send({ role: 'teacher' })
    teacherToken = t.body.data.token
    const s = await request(app).post('/api/demo/start').send({ role: 'student' })
    studentToken = s.body.data.token
    studentName = s.body.data.currentUser.name
  })
  const get = (url, token) => request(app).get(url).set('Authorization', `Bearer ${token}`)
  const isWeekday = (ymd) => { const d = new Date(`${ymd}T12:00:00`).getDay(); return d !== 0 && d !== 6 }

  it('GET /bookings/event-types renvoie des types avec les champs de la table', async () => {
    const res = await get('/api/demo/bookings/event-types', teacherToken)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(3)
    for (const t of res.body.data) {
      expect(t).toMatchObject({ title: expect.any(String), slug: expect.any(String), duration_minutes: expect.any(Number), is_active: 1 })
    }
  })

  it('GET /bookings/availability renvoie des plages hebdomadaires en semaine', async () => {
    const res = await get('/api/demo/bookings/availability', teacherToken)
    expect(res.body.data.length).toBeGreaterThan(0)
    for (const r of res.body.data) {
      expect(r.day_of_week).toBeGreaterThanOrEqual(1)
      expect(r.day_of_week).toBeLessThanOrEqual(5)
      expect(r.start_time < r.end_time).toBe(true)
    }
  })

  it('GET /bookings/my-bookings (enseignant) remplit la semaine courante et la suivante, jours ouvres seulement', async () => {
    const res = await get('/api/demo/bookings/my-bookings', teacherToken)
    const rows = res.body.data
    expect(rows.length).toBeGreaterThanOrEqual(4)
    // La semaine affichee (lundi -> dimanche) n'est jamais vide, quel que soit le jour.
    const monday = new Date(); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    const nextMonday = new Date(monday); nextMonday.setDate(monday.getDate() + 7)
    const thisWeek = rows.filter(b => { const t = new Date(b.start_datetime); return t >= monday && t < nextMonday })
    expect(thisWeek.length).toBeGreaterThanOrEqual(3)
    for (const b of rows) {
      expect(b).toMatchObject({ date: expect.any(String), start_time: expect.any(String), end_time: expect.any(String), event_type_title: expect.any(String), student_name: expect.any(String), status: 'confirmed' })
      expect(isWeekday(b.date)).toBe(true)
    }
  })

  it('GET /bookings/my-bookings (etudiant) ne renvoie que ses RDV, avec le nom du prof', async () => {
    const res = await get('/api/demo/bookings/my-bookings', studentToken)
    const rows = res.body.data
    expect(rows.length).toBeGreaterThan(0)
    for (const b of rows) {
      expect(b.student_name).toBe(studentName)
      expect(b.teacher_name).toBe('Prof. Lemaire')
    }
  })

  it('GET /bookings/campaigns : une campagne active dont les inscrits correspondent aux RDV', async () => {
    const res = await get('/api/demo/bookings/campaigns', teacherToken)
    const active = res.body.data.filter(c => c.status === 'active')
    expect(active).toHaveLength(1)
    const c = active[0]
    expect(c.invite_count).toBe(c.invites.length)
    expect(c.booked_count).toBe(c.invites.filter(i => i.booking_id).length)
    expect(c.booked_count).toBeGreaterThan(0)
    expect(Array.isArray(c.hebdo_rules)).toBe(true)
  })

  it('GET /bookings/me/public-link ne propose pas de lien public en demo', async () => {
    const res = await get('/api/demo/bookings/me/public-link', teacherToken)
    expect(res.body.data.publicUrl).toBeNull()
  })
})
