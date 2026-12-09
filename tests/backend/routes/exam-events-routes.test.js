// ─── Tests routes /api/exam-events (mode examen surveille) ──────────────────
// Lecture reservee aux enseignants responsables de la promo du travail,
// ecriture reservee aux eleves de la promo.
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

let app
let student1Token, student2Token, teacher1Token, teacher2Token, adminToken

const EXAMEN_PROMO1   = 400
const DEVOIR_PROMO1   = 401
const EXAMEN_PROMO2   = 402

beforeAll(() => {
  setupTestDb()
  const db = getTestDb()

  // Promo 2, son eleve et son enseignant (responsable de la promo 2 seulement).
  // L'enseignant 1 (fixture) est responsable de la promo 1.
  db.exec(`INSERT OR IGNORE INTO promotions (id, name, color) VALUES (2, 'Promo B', '#E74C3C')`)
  db.exec(`INSERT OR IGNORE INTO channels (id, promo_id, name, type) VALUES (10, 2, 'promo2-general', 'chat')`)
  db.prepare(
    `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
     VALUES (2, 2, 'Alice Martin', 'alice@test.fr', 'AM', 'hash', 0)`
  ).run()
  db.prepare(
    `INSERT OR IGNORE INTO teachers (id, name, email, password, must_change_password, role)
     VALUES (2, 'Prof B', 'profb@test.fr', 'hash', 0, 'teacher')`
  ).run()
  db.exec(`INSERT OR IGNORE INTO teacher_promos (teacher_id, promo_id) VALUES (2, 2)`)

  db.exec(`
    INSERT INTO travaux (id, promo_id, channel_id, title, deadline, type, published, requires_submission, exam_mode)
    VALUES
      (${EXAMEN_PROMO1}, 1, 1,  'Examen Python',    '2099-12-31T23:59:00Z', 'cctl',     1, 1, 1),
      (${DEVOIR_PROMO1}, 1, 1,  'Devoir classique', '2099-12-31T23:59:00Z', 'livrable', 1, 1, 0),
      (${EXAMEN_PROMO2}, 2, 10, 'Examen promo B',   '2099-12-31T23:59:00Z', 'cctl',     1, 1, 1);
  `)
  db.prepare(
    `INSERT INTO exam_events (travail_id, student_id, type, ts, payload)
     VALUES (?, 1, 'focus_loss', 1700000000000, '{"durationMs":3200}')`
  ).run(EXAMEN_PROMO1)

  student1Token = jwt.sign({ id: 1,  name: 'Jean Dupont',  type: 'student', promo_id: 1 }, JWT_SECRET)
  student2Token = jwt.sign({ id: 2,  name: 'Alice Martin', type: 'student', promo_id: 2 }, JWT_SECRET)
  teacher1Token = jwt.sign({ id: -1, name: 'Prof Test',    type: 'teacher', promo_id: null }, JWT_SECRET)
  teacher2Token = jwt.sign({ id: -2, name: 'Prof B',       type: 'teacher', promo_id: null }, JWT_SECRET)
  adminToken    = jwt.sign({ id: -3, name: 'Admin',        type: 'admin',   promo_id: null }, JWT_SECRET)

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  const auth = require('../../../server/middleware/auth')
  app.use('/api/exam-events', auth, require('../../../server/routes/exam-events'))
})

afterAll(() => teardownTestDb())

const get  = (path, token) => request(app).get(path).set('Authorization', `Bearer ${token}`)
const post = (body, token) => request(app).post('/api/exam-events').set('Authorization', `Bearer ${token}`).send(body)

describe('GET /api/exam-events (post-mortem)', () => {
  test('l enseignant responsable de la promo lit les evenements', async () => {
    const res = await get(`/api/exam-events?travailId=${EXAMEN_PROMO1}`, teacher1Token)
    expect(res.status).toBe(200)
    expect(res.body.data.some(e => e.type === 'focus_loss' && e.student_id === 1)).toBe(true)
  })

  test('un enseignant d une autre promo ne les lit PAS', async () => {
    const res = await get(`/api/exam-events?travailId=${EXAMEN_PROMO1}`, teacher2Token)
    expect(res.status).toBe(403)
    expect(res.body.data).toBeUndefined()
  })

  test('un admin les lit', async () => {
    const res = await get(`/api/exam-events?travailId=${EXAMEN_PROMO1}`, adminToken)
    expect(res.status).toBe(200)
  })

  test('un eleve ne les lit pas, meme dans sa promo', async () => {
    const res = await get(`/api/exam-events?travailId=${EXAMEN_PROMO1}`, student1Token)
    expect(res.status).toBe(403)
  })
})

describe('GET /api/exam-events/summary', () => {
  test('l enseignant responsable de la promo lit le resume', async () => {
    const res = await get(`/api/exam-events/summary?travailId=${EXAMEN_PROMO1}`, teacher1Token)
    expect(res.status).toBe(200)
  })

  test('un enseignant d une autre promo ne le lit PAS', async () => {
    const res = await get(`/api/exam-events/summary?travailId=${EXAMEN_PROMO1}`, teacher2Token)
    expect(res.status).toBe(403)
  })
})

describe('POST /api/exam-events', () => {
  test('un eleve de la promo enregistre un evenement a son nom', async () => {
    const res = await post({ travailId: EXAMEN_PROMO1, type: 'heartbeat' }, student1Token)
    expect(res.status).toBe(200)
    const row = getTestDb().prepare(
      `SELECT student_id FROM exam_events WHERE travail_id = ? AND type = 'heartbeat'`
    ).get(EXAMEN_PROMO1)
    expect(row.student_id).toBe(1)
  })

  test('un eleve d une autre promo est refuse', async () => {
    const res = await post({ travailId: EXAMEN_PROMO1, type: 'heartbeat' }, student2Token)
    expect(res.status).toBe(403)
  })

  test('un enseignant est refuse net (403, pas 500)', async () => {
    const res = await post({ travailId: EXAMEN_PROMO1, type: 'focus_loss' }, teacher1Token)
    expect(res.status).toBe(403)
  })

  test('un devoir qui n est pas un examen renvoie 400', async () => {
    const res = await post({ travailId: DEVOIR_PROMO1, type: 'heartbeat' }, student1Token)
    expect(res.status).toBe(400)
  })

  test('un devoir inexistant renvoie 404', async () => {
    const res = await post({ travailId: 999999, type: 'heartbeat' }, student1Token)
    expect(res.status).toBe(404)
  })

  test('l eleve de la promo B ecrit dans l examen de sa promo', async () => {
    const res = await post({ travailId: EXAMEN_PROMO2, type: 'exam_start' }, student2Token)
    expect(res.status).toBe(200)
  })
})
