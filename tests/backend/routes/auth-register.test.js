
process.env.NODE_ENV = 'test'

const express = require('express')
const request = require('supertest')
const { setupTestDb, teardownTestDb } = require('../helpers/setup')
const { TEST_PASSWORD, JWT_SECRET } = require('../helpers/fixtures')

let app

beforeAll(() => {
  setupTestDb()
  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  app.use('/api/auth', require('../../../server/routes/auth'))
})
afterAll(() => teardownTestDb())

describe('POST /api/auth/register', () => {
  it('succeeds with valid payload', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Claire Durand',
        email: 'claire.durand@viacesi.fr',
        password: TEST_PASSWORD,
        promoId: 1,
      })
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })

  it('rejects missing name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'missing@viacesi.fr',
        password: TEST_PASSWORD,
        promoId: 1,
      })
    // validate middleware returns { ok: false } or express default error
    expect(res.status).toBeGreaterThanOrEqual(400)
    if (res.body?.ok !== undefined) {
      expect(res.body.ok).toBe(false)
    }
  })

  it('rejects missing email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'No Email',
        password: TEST_PASSWORD,
        promoId: 1,
      })
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('rejects password shorter than 8 chars', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Short Pwd',
        email: 'shortpwd@viacesi.fr',
        password: 'Ab1!',
        promoId: 1,
      })
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('accepts non-@viacesi.fr email (external school)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'External Student',
        email: 'ext@autreschool.fr',
        password: TEST_PASSWORD,
        promoId: 1,
      })
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })

  it('rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Claire Clone',
        email: 'claire.durand@viacesi.fr',
        password: TEST_PASSWORD,
        promoId: 1,
      })
    expect(res.body.ok).toBe(false)
    expect(res.body.error).toMatch(/déjà utilisée/)
  })

  it('can login after registration', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'claire.durand@viacesi.fr', password: TEST_PASSWORD })
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.token).toBeDefined()
    expect(res.body.data.type).toBe('student')
    expect(res.body.data.name).toBe('Claire Durand')
  })
})

// ── Regression : inscription libre non bornee (n'importe qui, n'importe quelle promo)
describe('POST /api/auth/register — politique REGISTER_ALLOWED_DOMAINS', () => {
  const ORIGINAL_ENV = process.env.NODE_ENV
  const ORIGINAL_DOMAINS = process.env.REGISTER_ALLOWED_DOMAINS
  afterEach(() => {
    process.env.NODE_ENV = ORIGINAL_ENV
    if (ORIGINAL_DOMAINS === undefined) delete process.env.REGISTER_ALLOWED_DOMAINS
    else process.env.REGISTER_ALLOWED_DOMAINS = ORIGINAL_DOMAINS
  })

  const payload = (email) => ({ name: 'Test Policy', email, password: TEST_PASSWORD, promoId: 1 })

  it('fermee par defaut en production', async () => {
    process.env.NODE_ENV = 'production'
    delete process.env.REGISTER_ALLOWED_DOMAINS
    const res = await request(app).post('/api/auth/register').send(payload('closed@viacesi.fr'))
    expect(res.status).toBe(403)
    expect(res.body.error).toMatch(/fermées/)
  })

  it('refuse un domaine hors liste', async () => {
    process.env.NODE_ENV = 'production'
    process.env.REGISTER_ALLOWED_DOMAINS = 'viacesi.fr, @cesi.fr'
    const res = await request(app).post('/api/auth/register').send(payload('intrus@gmail.com'))
    expect(res.status).toBe(403)
  })

  it('refuse un sous-domaine piege (viacesi.fr.evil.com)', async () => {
    process.env.NODE_ENV = 'production'
    process.env.REGISTER_ALLOWED_DOMAINS = 'viacesi.fr'
    const res = await request(app).post('/api/auth/register').send(payload('x@viacesi.fr.evil.com'))
    expect(res.status).toBe(403)
  })

  it('accepte un domaine de la liste (casse ignoree)', async () => {
    process.env.NODE_ENV = 'production'
    process.env.REGISTER_ALLOWED_DOMAINS = 'viacesi.fr,@cesi.fr'
    const res = await request(app).post('/api/auth/register').send(payload('Policy.OK@CESI.fr'))
    expect(res.status).toBe(200)
  })

  it('"*" ouvre explicitement les inscriptions', async () => {
    process.env.NODE_ENV = 'production'
    process.env.REGISTER_ALLOWED_DOMAINS = '*'
    const res = await request(app).post('/api/auth/register').send(payload('ouvert@ecole-externe.fr'))
    expect(res.status).toBe(200)
  })
})

describe('GET /api/auth/registration', () => {
  const ORIGINAL_ENV = process.env.NODE_ENV
  const ORIGINAL_DOMAINS = process.env.REGISTER_ALLOWED_DOMAINS
  afterEach(() => {
    process.env.NODE_ENV = ORIGINAL_ENV
    if (ORIGINAL_DOMAINS === undefined) delete process.env.REGISTER_ALLOWED_DOMAINS
    else process.env.REGISTER_ALLOWED_DOMAINS = ORIGINAL_DOMAINS
  })

  it('annonce une inscription fermée en production sans REGISTER_ALLOWED_DOMAINS', async () => {
    process.env.NODE_ENV = 'production'
    delete process.env.REGISTER_ALLOWED_DOMAINS
    const res = await request(app).get('/api/auth/registration')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, data: { registrationOpen: false } })
  })

  it('annonce une inscription ouverte avec une liste de domaines, sans la divulguer', async () => {
    process.env.NODE_ENV = 'production'
    process.env.REGISTER_ALLOWED_DOMAINS = 'viacesi.fr'
    const res = await request(app).get('/api/auth/registration')
    expect(res.body).toEqual({ ok: true, data: { registrationOpen: true } })
  })

  it('annonce une inscription ouverte en développement', async () => {
    process.env.NODE_ENV = 'development'
    delete process.env.REGISTER_ALLOWED_DOMAINS
    const res = await request(app).get('/api/auth/registration')
    expect(res.body.data.registrationOpen).toBe(true)
  })
})
