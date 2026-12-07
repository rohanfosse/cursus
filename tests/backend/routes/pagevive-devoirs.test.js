// ─── Chapitres Page vive dans les devoirs (C7) contre un faux Page vive ─────
//
// Recherche publique de Page vive (GET /api/content/search?q=, sans cle),
// ressources de categorie « pagevive », liens sur les devoirs de l'etudiant.
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

const faux = { panne: false, recherches: [] }
const RESULTATS = [
  { type: 'CHAPTER', title: 'La récursivité', subtitle: 'Cours · Algorithmique', href: '/algo/chapitre/recursivite', parent: 'Algorithmique', snippet: 'la <mark>récursivité</mark>', score: 61 },
  { type: 'EXERCISE', title: 'Factorielle', subtitle: 'Exercice · Algorithmique', href: '/exercices/algo/factorielle', parent: 'Algorithmique', snippet: null, score: 40 },
  { type: 'MODULE', title: 'Algorithmique', subtitle: 'Parcours complet', href: '/algo', parent: null, snippet: null, score: 30 },
  { type: 'CHAPTER', title: 'Piege', href: '//ailleurs.example/x' },
  { type: 'CHAPTER', title: 'Piege 2', href: 'https://ailleurs.example/x' },
  { type: 'AUTRE', title: 'Inconnu', href: '/x' },
]
let fauxServeur
let app
const tok = {}
const as = (who) => ({ Authorization: `Bearer ${tok[who]}` })
let site

beforeAll(async () => {
  setupTestDb()
  getTestDb().exec(`
    INSERT INTO travaux (id, promo_id, title, deadline, type) VALUES (1, 1, 'TP récursivité', '2030-01-01', 'livrable');
    INSERT INTO travaux (id, promo_id, title, deadline, type) VALUES (2, 1, 'TP sans lien', '2030-02-01', 'livrable');
  `)
  tok.prof    = jwt.sign({ id: -1, name: 'Prof Test', type: 'teacher', promo_id: null }, JWT_SECRET)
  tok.ta      = jwt.sign({ id: -2, name: 'Assistant TA', type: 'ta', promo_id: null }, JWT_SECRET)
  tok.student = jwt.sign({ id: 1, name: 'Jean Dupont', type: 'student', promo_id: 1 }, JWT_SECRET)

  const pv = express()
  pv.get('/api/content/search', (req, res) => {
    faux.recherches.push({ q: req.query.q, auth: req.headers.authorization })
    if (faux.panne) return res.status(503).json({ erreur: 'panne' })
    res.json({ query: req.query.q, results: RESULTATS })
  })
  await new Promise((resolve) => { fauxServeur = pv.listen(0, '127.0.0.1', resolve) })
  site = `http://127.0.0.1:${fauxServeur.address().port}`
  process.env.PAGEVIVE_URL = `${site}/`

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  const auth = require('../../../server/middleware/auth')
  app.use('/api/pagevive', auth, require('../../../server/routes/pagevive'))
  app.use('/api/resources', auth, require('../../../server/routes/resources'))
  app.use('/api/students', auth, require('../../../server/routes/students'))
})

afterAll(async () => {
  delete process.env.PAGEVIVE_URL
  await new Promise((resolve) => fauxServeur.close(resolve))
  teardownTestDb()
})

beforeEach(() => {
  faux.panne = false
  faux.recherches = []
  require('../../../server/services/pagevive').viderCacheRecherche()
})

describe('recherche de contenus', () => {
  const chercher = (who, q) => request(app).get(`/api/pagevive/recherche?q=${encodeURIComponent(q)}`).set(as(who))

  it('reservee aux enseignants', async () => {
    expect((await chercher('student', 'récursivité')).status).toBe(403)
    expect((await chercher('ta', 'récursivité')).status).toBe(403)
  })

  it('chapitres, exercices et parcours, adresses sur Page vive ; le reste ecarte', async () => {
    const res = await chercher('prof', 'récursivité')
    expect(res.status).toBe(200)
    expect(res.body.data.resultats).toEqual([
      { type: 'chapitre', titre: 'La récursivité', sousTitre: 'Cours · Algorithmique', url: `${site}/algo/chapitre/recursivite` },
      { type: 'exercice', titre: 'Factorielle', sousTitre: 'Exercice · Algorithmique', url: `${site}/exercices/algo/factorielle` },
      { type: 'parcours', titre: 'Algorithmique', sousTitre: 'Parcours complet', url: `${site}/algo` },
    ])
  })

  it('recherche publique : aucune cle ni rien sur l enseignant ne part', async () => {
    await chercher('prof', 'récursivité')
    expect(faux.recherches).toEqual([{ q: 'récursivité', auth: undefined }])
  })

  it('moins de 2 caracteres : rien, sans appel', async () => {
    const res = await chercher('prof', ' r ')
    expect(res.body.data.resultats).toEqual([])
    expect(faux.recherches).toHaveLength(0)
  })

  it('la meme recherche dans la minute ne repart pas vers Page vive', async () => {
    await chercher('prof', 'Récursivité')
    await chercher('prof', 'récursivité')
    expect(faux.recherches).toHaveLength(1)
  })

  it('Page vive en panne : 502 lisible', async () => {
    faux.panne = true
    const res = await chercher('prof', 'graphes')
    expect(res.status).toBe(502)
    expect(res.body.error).toMatch(/ne répond pas/)
  })
})

describe('ressources Page vive d un devoir', () => {
  const ajouter = (body) => request(app).post('/api/resources').set(as('prof')).send({ travailId: 1, type: 'link', ...body })

  it('un lien vers Page vive s ajoute ; un autre lien, ou un fichier, est refuse', async () => {
    expect((await ajouter({ name: 'La récursivité', pathOrUrl: `${site}/algo/chapitre/recursivite`, category: 'pagevive' })).status).toBe(200)
    expect((await ajouter({ name: 'Faux', pathOrUrl: 'https://ailleurs.example/algo', category: 'pagevive' })).status).toBe(400)
    expect((await ajouter({ name: 'Faux', pathOrUrl: 'javascript:alert(1)', category: 'pagevive' })).status).toBe(400)
    expect((await ajouter({ type: 'file', name: 'F', pathOrUrl: '/uploads/x.pdf', category: 'pagevive' })).status).toBe(400)
    // Les autres categories ne changent pas.
    expect((await ajouter({ name: 'Moodle', pathOrUrl: 'https://moodle.example/c', category: 'moodle' })).status).toBe(200)
  })

  it('la carte de l etudiant recoit les liens Page vive du devoir, dans l ordre, et eux seuls', async () => {
    await ajouter({ name: 'Factorielle', pathOrUrl: `${site}/exercices/algo/factorielle`, category: 'pagevive' })
    const res = await request(app).get('/api/students/1/assignments').set(as('student'))
    expect(res.status).toBe(200)
    const tp = res.body.data.find((t) => t.id === 1)
    expect(tp.pagevive_liens).toEqual([
      { nom: 'La récursivité', url: `${site}/algo/chapitre/recursivite` },
      { nom: 'Factorielle', url: `${site}/exercices/algo/factorielle` },
    ])
    expect(res.body.data.find((t) => t.id === 2).pagevive_liens).toEqual([])
  })

  it('le meme chapitre rattache deux fois au meme devoir ne fait pas de doublon', async () => {
    const url = `${site}/algo/chapitre/recursivite`
    const second = await ajouter({ name: 'La récursivité', pathOrUrl: url, category: 'pagevive' })
    expect(second.status).toBe(200)
    expect(second.body.data).toMatchObject({ changes: 0, dejaRattache: true })
    const n = getTestDb().prepare("SELECT COUNT(*) AS n FROM channel_documents WHERE travail_id = 1 AND path_or_url = ?").get(url).n
    expect(n).toBe(1)
    // Sur un autre devoir, il se rattache.
    expect((await request(app).post('/api/resources').set(as('prof'))
      .send({ travailId: 2, type: 'link', name: 'La récursivité', pathOrUrl: url, category: 'pagevive' })).body.data.changes).toBe(1)
  })
})
