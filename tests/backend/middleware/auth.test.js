
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const { JWT_SECRET } = require('../helpers/fixtures')

function buildApp() {
  const app = express()
  app.set('jwtSecret', JWT_SECRET)
  const authMiddleware = require('../../../server/middleware/auth')
  app.get('/protected', authMiddleware, (req, res) => {
    res.json({ user: req.user })
  })
  return app
}

describe('auth middleware', () => {
  it('rejects requests without Authorization header', async () => {
    const res = await request(buildApp()).get('/protected')
    expect(res.status).toBe(401)
    expect(res.body.ok).toBe(false)
  })

  it('rejects requests with malformed Authorization header', async () => {
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', 'Basic sometoken')
    expect(res.status).toBe(401)
  })

  it('rejects invalid tokens', async () => {
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token')
    expect(res.status).toBe(401)
    expect(res.body.error).toMatch(/invalide|expiré/)
  })

  it('passes with valid token and populates req.user', async () => {
    const token = jwt.sign({ id: 1, name: 'Test', type: 'student' }, JWT_SECRET)
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.user.name).toBe('Test')
    expect(res.body.user.id).toBe(1)
  })

  it('rejects expired tokens', async () => {
    const token = jwt.sign({ id: 1, name: 'Test' }, JWT_SECRET, { expiresIn: '-1s' })
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
  })

  // ── Regression : jetons signes mais sans identite utilisateur ──────────────
  // Les autorisations traitent "pas etudiant" comme "enseignant" : un jeton
  // sans `type` valide ne doit jamais passer.
  it.each([
    ['sans type',           { id: 1, name: 'X' }],
    ['type inconnu',        { id: 1, name: 'X', type: 'pilote' }],
    ['sans id',             { name: 'X', type: 'teacher' }],
    ['scope demo',          { id: -1, name: 'X', type: 'teacher', scope: 'demo' }],
    ['payload demo brut',   { scope: 'demo', sessionId: 's', tenantId: 't', role: 'teacher' }],
  ])('rejects tokens %s', async (_label, payload) => {
    const token = jwt.sign(payload, JWT_SECRET)
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
  })

  it('rejects a demo token stripped of its prefix', async () => {
    const { demoSecret } = require('../../../server/utils/authToken')
    const demo = jwt.sign({ scope: 'demo', sessionId: 's', tenantId: 't', role: 'teacher' }, demoSecret(JWT_SECRET))
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${demo}`)
    expect(res.status).toBe(401)
  })

  it('rejects tokens signed with alg none', async () => {
    const token = jwt.sign({ id: 1, name: 'X', type: 'student' }, null, { algorithm: 'none' })
    const res = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
  })
})
