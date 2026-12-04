/**
 * Demo (web) : fil de notifications et indicateur de frappe.
 *  - notification feed inclut les messages des bots + les DMs
 *  - typing-feed
 * (Les tests Live de ce fichier sont partis avec le module Live, v2.344.0.)
 */
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'

const request = require('supertest')
const express = require('express')

function buildApp() {
  const app = express()
  app.use(express.json())
  app.set('jwtSecret', process.env.JWT_SECRET)
  app.use('/api/demo', require('../../../server/routes/demo'))
  return app
}

async function startSession(app, role = 'student') {
  const res = await request(app).post('/api/demo/start').send({ role })
  return { token: res.body.data.token, user: res.body.data.currentUser }
}

const auth = (token) => ({ Authorization: `Bearer ${token}` })

describe('Notification feed + typing feed', () => {
  const app = buildApp()

  it('GET /notifications/feed retourne { events, lastId } avec since=0', async () => {
    const { token } = await startSession(app)
    const res = await request(app).get('/api/demo/notifications/feed?since=0').set(auth(token))
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('events')
    expect(res.body.data).toHaveProperty('lastId')
    expect(Array.isArray(res.body.data.events)).toBe(true)
  })

  it('GET /notifications/feed inclut les DMs entrants avec isDm=true', async () => {
    const { token, user } = await startSession(app)
    const { sendWelcomeDm } = require('../../../server/services/demoBots')
    const { getDemoDb } = require('../../../server/db/demo-connection')
    const sess = getDemoDb().prepare(
      `SELECT tenant_id FROM demo_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 1`
    ).get(user.id)
    sendWelcomeDm(getDemoDb(), sess.tenant_id, user.id)

    const res = await request(app).get('/api/demo/notifications/feed?since=0').set(auth(token))
    const dmEvent = res.body.data.events.find(e => e.isDm)
    expect(dmEvent).toBeTruthy()
    expect(dmEvent.preview).toBeTruthy()
  })

  it('GET /typing-feed retourne entries vide par defaut', async () => {
    const { token } = await startSession(app)
    const res = await request(app).get('/api/demo/typing-feed').set(auth(token))
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.entries)).toBe(true)
  })

  it('GET /typing-feed remonte un flag pose par setTyping', async () => {
    const { token, user } = await startSession(app)
    const { setTyping, clearTyping } = require('../../../server/services/demoBots')
    const { getDemoDb } = require('../../../server/db/demo-connection')
    const sess = getDemoDb().prepare(
      `SELECT tenant_id FROM demo_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 1`
    ).get(user.id)
    const channel = getDemoDb().prepare(
      `SELECT id FROM demo_channels WHERE tenant_id = ? LIMIT 1`
    ).get(sess.tenant_id)

    setTyping(sess.tenant_id, channel.id, 'Lucas Bernard', 5000)
    const res = await request(app).get('/api/demo/typing-feed').set(auth(token))
    const lucas = res.body.data.entries.find(e => e.authorName === 'Lucas Bernard')
    expect(lucas).toBeTruthy()
    expect(lucas.channelId).toBe(channel.id)

    clearTyping(sess.tenant_id, channel.id)
  })
})
