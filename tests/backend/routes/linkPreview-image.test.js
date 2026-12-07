// ─── Proxy des images d'apercu de lien : jeton de fichier accepte ───────────
//
// Une <img src> ne porte pas d'en-tete Authorization : le proxy accepte le
// jeton de fichier (?ft=), comme /uploads, jamais le jeton de session dans
// l'adresse. Les cibles privees restent refusees (garde SSRF), ce qui permet
// de verifier l'authentification sans sortir sur le reseau.
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { signFileToken } = require('../../../server/utils/authToken')
const { jetonDeFichierOuSession } = require('../../../server/middleware/uploadsAuth')
const { proxyImage } = require('../../../server/routes/linkPreview')

const SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const app = express()
app.get('/api/link-preview/image', jetonDeFichierOuSession(SECRET), ...proxyImage)

const cible = encodeURIComponent('http://127.0.0.1/image.png')
const utilisateur = { id: 1, name: 'Jean Dupont', type: 'student', promo_id: 1 }

describe('GET /api/link-preview/image', () => {
  it('sans rien : 401', async () => {
    expect((await request(app).get(`/api/link-preview/image?url=${cible}`)).status).toBe(401)
  })

  it('jeton de fichier : authentifie (puis la garde SSRF refuse la cible privee)', async () => {
    const { token } = signFileToken(utilisateur, SECRET)
    const res = await request(app).get(`/api/link-preview/image?url=${cible}&ft=${encodeURIComponent(token)}`)
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/priv/i)
  })

  it('jeton de session dans l adresse : refuse', async () => {
    const session = jwt.sign(utilisateur, SECRET)
    expect((await request(app).get(`/api/link-preview/image?url=${cible}&ft=${session}`)).status).toBe(401)
  })

  it('en-tete de session : authentifie', async () => {
    const session = jwt.sign(utilisateur, SECRET)
    const res = await request(app).get(`/api/link-preview/image?url=${cible}`).set('Authorization', `Bearer ${session}`)
    expect(res.status).toBe(400)
  })
})
