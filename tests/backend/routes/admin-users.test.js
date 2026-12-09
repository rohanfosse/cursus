// ─── Tests admin users routes — list, search, update, reset, delete ──────────
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

let app, studentToken, teacherToken, adminToken

// Comptes dedies aux tests de hierarchie (ids hors plage des migrations)
const TA_ID = 50, ADMIN_ID = 51, PEER_TEACHER_ID = 52
const OTHER_PROMO_ID = 3, OTHER_STUDENT_ID = 30

beforeAll(() => {
  const db = setupTestDb()

  // Seed teacher_promos for teacher id=1, promo_id=1
  try {
    db.prepare('INSERT OR IGNORE INTO teacher_promos (teacher_id, promo_id) VALUES (1, 1)').run()
  } catch { /* already seeded */ }

  // Add a second student for search/filter tests
  db.prepare(
    `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
     VALUES (2, 1, 'Marie Curie', 'marie@test.fr', 'MC', 'hash', 0)`
  ).run()

  // Add a pilote (role=pilote, not teacher) for delete tests
  db.prepare(
    `INSERT OR IGNORE INTO teachers (id, name, email, password, must_change_password, role)
     VALUES (2, 'Pilote Test', 'pilote@test.fr', 'hash', 0, 'pilote')`
  ).run()

  const insT = db.prepare(
    `INSERT OR REPLACE INTO teachers (id, name, email, password, must_change_password, role)
     VALUES (?, ?, ?, 'hash', 0, ?)`
  )
  insT.run(TA_ID, 'TA Test', 'ta-sec@test.fr', 'ta')
  insT.run(ADMIN_ID, 'Admin Test', 'admin-sec@test.fr', 'admin')
  insT.run(PEER_TEACHER_ID, 'Autre Prof', 'peer-sec@test.fr', 'teacher')
  db.prepare(`INSERT OR IGNORE INTO promotions (id, name, color) VALUES (?, 'Promo Autre', '#000000')`).run(OTHER_PROMO_ID)
  db.prepare('DELETE FROM teacher_promos WHERE teacher_id = 1 AND promo_id = ?').run(OTHER_PROMO_ID)
  db.prepare(
    `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
     VALUES (?, ?, 'Hors Promo', 'hors@test.fr', 'HP', 'hash', 0)`
  ).run(OTHER_STUDENT_ID, OTHER_PROMO_ID)

  studentToken = jwt.sign({ id: 1, name: 'Jean Dupont', type: 'student', promo_id: 1 }, JWT_SECRET)
  teacherToken = jwt.sign({ id: -1, name: 'Prof Test', type: 'teacher', promo_id: null }, JWT_SECRET)
  adminToken   = jwt.sign({ id: -1, name: 'Prof Test', type: 'admin', promo_id: null }, JWT_SECRET)

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  const auth = require('../../../server/middleware/auth')
  app.use('/api/admin', auth, require('../../../server/routes/admin/index'))
})

afterAll(() => teardownTestDb())

// ═══════════════════════════════════════════
//  GET /api/admin/users — list users
// ═══════════════════════════════════════════
describe('GET /api/admin/users', () => {
  it('student is blocked (403)', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${studentToken}`)
    expect(res.status).toBe(403)
    expect(res.body.ok).toBe(false)
  })

  it('teacher CAN list users (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('admin can list users', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })

  it('teacher CAN use search filter (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users?search=Marie')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('search en tableau (?search=a&search=b) est ignore, pas cherche en "a,b"', async () => {
    const auth = ['Authorization', `Bearer ${adminToken}`]
    const tous = await request(app).get('/api/admin/users').set(...auth)
    const res  = await request(app).get('/api/admin/users?search=Marie&search=Curie').set(...auth)
    expect(res.status).toBe(200)
    expect(JSON.stringify(res.body.data)).toBe(JSON.stringify(tous.body.data))
  })

  it('teacher CAN use promo_id filter (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users?promo_id=1')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('teacher CAN use pagination (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users?page=1&limit=1')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })
})

// ═══════════════════════════════════════════
//  GET /api/admin/users/:id — user detail
// ═══════════════════════════════════════════
describe('GET /api/admin/users/:id', () => {
  it('student is blocked (403)', async () => {
    const res = await request(app)
      .get('/api/admin/users/1')
      .set('Authorization', `Bearer ${studentToken}`)
    expect(res.status).toBe(403)
  })

  it('teacher CAN get student detail (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users/1')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('teacher CAN access user detail for nonexistent user (promo route)', async () => {
    const res = await request(app)
      .get('/api/admin/users/99999')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })
})

// ═══════════════════════════════════════════
//  PATCH /api/admin/users/:id — update user
// ═══════════════════════════════════════════
describe('PATCH /api/admin/users/:id', () => {
  it('student is blocked (403)', async () => {
    const res = await request(app)
      .patch('/api/admin/users/2')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Hacked' })
    expect(res.status).toBe(403)
  })

  it('teacher CAN update a student name (promo route)', async () => {
    const res = await request(app)
      .patch('/api/admin/users/2')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Marie Curie-Sklodowska' })
    expect(res.status).not.toBe(403)
  })

  it('teacher CAN update a TA (role inferieur)', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/-${TA_ID}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'TA Renomme' })
    expect(res.status).toBe(200)
  })

  it('teacher CANNOT update an admin or another teacher', async () => {
    for (const id of [ADMIN_ID, PEER_TEACHER_ID]) {
      const res = await request(app)
        .patch(`/api/admin/users/-${id}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ email: 'pirate@evil.com' })
      expect(res.status).toBe(403)
    }
    const row = getTestDb().prepare('SELECT email FROM teachers WHERE id = ?').get(ADMIN_ID)
    expect(row.email).toBe('admin-sec@test.fr')
  })

  it('teacher CANNOT move a student into a promo he does not own', async () => {
    const res = await request(app)
      .patch('/api/admin/users/2')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ promo_id: OTHER_PROMO_ID })
    expect(res.status).toBe(403)
  })

  it('teacher CANNOT update a student of a promo he does not own', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${OTHER_STUDENT_ID}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Hacked' })
    expect(res.status).toBe(403)
  })

  it('teacher CAN access update route with empty body (promo route)', async () => {
    const res = await request(app)
      .patch('/api/admin/users/2')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({})
    expect(res.status).not.toBe(403)
  })
})

// ═══════════════════════════════════════════
//  POST /api/admin/users/:id/reset-password
// ═══════════════════════════════════════════
describe('POST /api/admin/users/:id/reset-password', () => {
  it('student is blocked (403)', async () => {
    const res = await request(app)
      .post('/api/admin/users/2/reset-password')
      .set('Authorization', `Bearer ${studentToken}`)
    expect(res.status).toBe(403)
  })

  it('teacher CAN reset a student password (promo route)', async () => {
    const res = await request(app)
      .post('/api/admin/users/2/reset-password')
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('teacher CAN reset a TA password (role inferieur)', async () => {
    const res = await request(app)
      .post(`/api/admin/users/-${TA_ID}/reset-password`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(200)
  })

  it('teacher CANNOT reset the admin password — regression prise de compte', async () => {
    const before = getTestDb().prepare('SELECT password FROM teachers WHERE id = ?').get(ADMIN_ID).password
    const res = await request(app)
      .post(`/api/admin/users/-${ADMIN_ID}/reset-password`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(403)
    expect(res.body.data?.tempPassword).toBeUndefined()
    const after = getTestDb().prepare('SELECT password FROM teachers WHERE id = ?').get(ADMIN_ID).password
    expect(after).toBe(before)
  })

  it('teacher CANNOT reset another teacher password', async () => {
    const res = await request(app)
      .post(`/api/admin/users/-${PEER_TEACHER_ID}/reset-password`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(403)
  })

  it('teacher CANNOT reset the password of a student outside his promos', async () => {
    const res = await request(app)
      .post(`/api/admin/users/${OTHER_STUDENT_ID}/reset-password`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(403)
  })

  it('admin CAN reset a teacher password', async () => {
    const res = await request(app)
      .post(`/api/admin/users/-${PEER_TEACHER_ID}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.tempPassword).toBeDefined()
  })

  it('returns 404 for an unknown account', async () => {
    const res = await request(app)
      .post('/api/admin/users/-9999/reset-password')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(404)
  })
})

// ═══════════════════════════════════════════
//  DELETE /api/admin/users/:id
// ═══════════════════════════════════════════
describe('DELETE /api/admin/users/:id', () => {
  let deletableStudentId

  beforeAll(() => {
    const db = getTestDb()
    const info = db.prepare(
      `INSERT INTO students (promo_id, name, email, avatar_initials, password, must_change_password)
       VALUES (1, 'A Supprimer', 'suppr@test.fr', 'AS', 'hash', 0)`
    ).run()
    deletableStudentId = info.lastInsertRowid
  })

  it('student is blocked (403)', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${deletableStudentId}`)
      .set('Authorization', `Bearer ${studentToken}`)
    expect(res.status).toBe(403)
  })

  it('teacher CAN delete a student (promo route)', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${deletableStudentId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).not.toBe(403)
  })

  it('teacher CANNOT delete a teacher with role=teacher (business rule)', async () => {
    const res = await request(app)
      .delete('/api/admin/users/-1')
      .set('Authorization', `Bearer ${teacherToken}`)
    // 403 here is a business rule (cannot delete Responsable Pédagogique), not an auth block
    expect(res.status).toBe(403)
    expect(res.body.error).toMatch(/Responsable/i)
  })

  it('teacher CANNOT delete an admin', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/-${ADMIN_ID}`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(403)
    expect(getTestDb().prepare('SELECT 1 FROM teachers WHERE id = ?').get(ADMIN_ID)).toBeTruthy()
  })

  it('teacher CANNOT delete a student outside his promos', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/${OTHER_STUDENT_ID}`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(403)
  })

  it('teacher CAN delete a TA (role inferieur)', async () => {
    const res = await request(app)
      .delete(`/api/admin/users/-${TA_ID}`)
      .set('Authorization', `Bearer ${teacherToken}`)
    expect(res.status).toBe(200)
  })
})
