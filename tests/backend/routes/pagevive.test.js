// ─── Liaison avec Page vive (C3) contre un faux Page vive ───────────────────
//
// Le faux serveur suit le contrat du brief (.claude/specs/brief-pagevive-p1-p7.md) :
// GET /api/cursus/v1/promos, cle en Bearer, 401 pour une cle inconnue.
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

const CLE_A = 'pv_' + 'a'.repeat(43)
const CLE_B = 'pv_' + 'b'.repeat(43)

// ── Faux Page vive ──────────────────────────────────────────────────────────
const faux = { panne: false, revoquees: new Set(), recu: [], passes: [], adresse: null, parties: {}, seances: null, point: undefined, lectures: [] }
const PROMOS = {
  [CLE_A]: [
    { id: 'pvA1', nom: 'CPI A2 2026', archivee: false, espaces: [{ nom: 'cpi-a2', titre: 'CPI A2' }] },
    { id: 'pvA2', nom: 'CPI A1 2026', archivee: false, espaces: [{ nom: 'cpi-a1', titre: 'CPI A1' }] },
    { nom: 'sans identifiant', espaces: [] },
  ],
  [CLE_B]: [
    { id: 'pvB1', nom: 'Autre compte', archivee: true, espaces: [{ nom: 'autre' }] },
  ],
}
let fauxServeur

const SEANCES = [
  {
    date: '2026-12-01T09:12:00.000Z', titre: 'Récursivité', quizId: 'recursivite-1', participants: 18, taux: 0.72, xp: 340,
    aRevoir: [
      { enonce: 'Que renvoie f(0) ?', taux: 0.33, fausseFrequente: 'None' },
      { enonce: 'Q2', taux: 0.4 }, { enonce: 'Q3', taux: 0.5 }, { enonce: 'Q4 en trop', taux: 0.6 },
    ],
    // Ce qui ne doit jamais passer, meme envoye par erreur :
    pseudos: ['Lina', 'Tom'], avis: 'trop dur, Lina a triche',
  },
  { date: '2026-11-24T09:00:00.000Z', titre: 'Boucles', participants: 20, taux: 1.7, xp: -3, aRevoir: 'non' },
  { titre: 'Sans date' },
]
const POINT = {
  titre: 'Point de la semaine 48',
  closLe: '2026-11-28T16:40:00.000Z',
  telephones: 17,
  meteo: { crans: ['Très bien', 'Bien', 'Bof', 'Difficile'], totaux: [5, 8, 3, 1] },
  nuage: [{ mot: 'exemples', nombre: 2 }, { mot: 'récursivité', nombre: 6 }, { mot: 'vide', nombre: 0 }],
  duJour: [
    { question: "Qu'est-ce qui t'a le plus servi ?", nuage: [{ mot: 'exemples', nombre: 4 }] },
    { question: 'Le rythme ?', options: ['Lent', 'Bien', 'Rapide'], totaux: [2, 10, 5] },
    { question: 'Une phrase pour le prof ?', phrases: ['Lina : merci', 'Tom : trop vite'] },
  ],
}

let app
const tok = {}
const as = (who) => ({ Authorization: `Bearer ${tok[who]}` })

beforeAll(async () => {
  setupTestDb()
  const db = getTestDb()
  db.exec(`
    INSERT OR IGNORE INTO promotions (id, name, color) VALUES (2, 'Promo B', '#E74C3C');
    INSERT INTO teachers (id, name, email, password, role) VALUES (3, 'Prof B', 'profb@test.fr', 'hash', 'teacher');
    INSERT INTO teacher_promos (teacher_id, promo_id) VALUES (3, 2);
    INSERT INTO projects (id, promo_id, name, created_by) VALUES (1, 1, 'Projet P1', 1);
    INSERT INTO teacher_projects (teacher_id, project_id) VALUES (2, 1);
    INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
      VALUES (2, 2, 'Alice Martin', 'alice@test.fr', 'AM', 'hash', 0);
  `)
  tok.prof    = jwt.sign({ id: -1, name: 'Prof Test', type: 'teacher', promo_id: null }, JWT_SECRET)
  tok.profB   = jwt.sign({ id: -3, name: 'Prof B',    type: 'teacher', promo_id: null }, JWT_SECRET)
  tok.ta      = jwt.sign({ id: -2, name: 'Assistant TA', type: 'ta', promo_id: null }, JWT_SECRET)
  tok.student = jwt.sign({ id: 1, name: 'Jean Dupont', type: 'student', promo_id: 1 }, JWT_SECRET)

  const pv = express()
  pv.get('/api/cursus/v1/promos', (req, res) => {
    faux.recu.push(req.headers.authorization)
    if (faux.panne) return res.status(503).json({ erreur: 'panne' })
    const cle = (req.headers.authorization || '').replace('Bearer ', '')
    if (!PROMOS[cle] || faux.revoquees.has(cle)) return res.status(401).json({ erreur: 'cle-invalide' })
    res.json({ promos: PROMOS[cle] })
  })
  pv.post('/api/cursus/v1/espaces/:nom/laissez-passer', express.json(), (req, res) => {
    faux.passes.push({ nom: req.params.nom, headers: req.headers, body: req.body })
    if (faux.panne) return res.status(503).json({ erreur: 'panne' })
    const cle = (req.headers.authorization || '').replace('Bearer ', '')
    if (!PROMOS[cle] || faux.revoquees.has(cle)) return res.status(401).json({ erreur: 'cle-invalide' })
    if (req.params.nom === 'disparu') return res.status(404).json({ erreur: 'introuvable' })
    const origine = `http://127.0.0.1:${fauxServeur.address().port}`
    res.json({
      url: faux.adresse ?? `${origine}/espace/${req.params.nom}/entree?integre=1#passe=secret`,
      expireLe: '2026-12-04T09:04:00.000Z',
    })
  })
  pv.get('/api/cursus/v1/parties', (req, res) => {
    if (faux.panne) return res.status(503).json({ erreur: 'panne' })
    const cle = (req.headers.authorization || '').replace('Bearer ', '')
    if (!PROMOS[cle] || faux.revoquees.has(cle)) return res.status(401).json({ erreur: 'cle-invalide' })
    res.json({ parties: faux.parties[cle] ?? [] })
  })
  const cleOuvre = (req, res) => {
    if (faux.panne) { res.status(503).json({ erreur: 'panne' }); return false }
    const cle = (req.headers.authorization || '').replace('Bearer ', '')
    if (!PROMOS[cle] || faux.revoquees.has(cle)) { res.status(401).json({ erreur: 'cle-invalide' }); return false }
    return true
  }
  pv.get('/api/cursus/v1/promos/:id/seances', (req, res) => {
    faux.lectures.push({ seances: req.params.id, limite: req.query.limite, headers: req.headers })
    if (!cleOuvre(req, res)) return
    if (req.params.id !== 'pvA1') return res.status(404).json({ erreur: 'introuvable' })
    res.json({ seances: faux.seances ?? SEANCES })
  })
  pv.get('/api/cursus/v1/espaces/:nom/point', (req, res) => {
    faux.lectures.push({ point: req.params.nom })
    if (!cleOuvre(req, res)) return
    res.json({ point: faux.point === undefined ? POINT : faux.point })
  })
  await new Promise((resolve) => { fauxServeur = pv.listen(0, '127.0.0.1', resolve) })
  process.env.PAGEVIVE_URL = `http://127.0.0.1:${fauxServeur.address().port}/`

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  app.use('/api/pagevive', require('../../../server/middleware/auth'), require('../../../server/routes/pagevive'))
})

afterAll(async () => {
  delete process.env.PAGEVIVE_URL
  await new Promise((resolve) => fauxServeur.close(resolve))
  teardownTestDb()
})

beforeEach(() => {
  faux.panne = false; faux.revoquees.clear(); faux.recu = []; faux.passes = []; faux.adresse = null
  faux.parties = {}; faux.seances = null; faux.point = undefined; faux.lectures = []
})

describe('acces', () => {
  it('reserve aux enseignants : etudiant et intervenant 403', async () => {
    expect((await request(app).get('/api/pagevive/cle').set(as('student'))).status).toBe(403)
    expect((await request(app).get('/api/pagevive/cle').set(as('ta'))).status).toBe(403)
  })
})

describe('cle de liaison', () => {
  it('aucune cle au depart', async () => {
    const res = await request(app).get('/api/pagevive/cle').set(as('prof'))
    expect(res.body.data).toEqual({ cle: null })
  })

  it('format invalide : 400, sans appel a Page vive', async () => {
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: 'mon-mot-de-passe' })
    expect(res.status).toBe(400)
    expect(faux.recu).toHaveLength(0)
  })

  it('cle refusee par Page vive : 400, rien d enregistre', async () => {
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: 'pv_' + 'z'.repeat(43) })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/refuse/)
    expect(getTestDb().prepare('SELECT COUNT(*) AS n FROM pagevive_cles').get().n).toBe(0)
  })

  it('Page vive en panne : 502 avec un message lisible', async () => {
    faux.panne = true
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    expect(res.status).toBe(502)
    expect(res.body.error).toMatch(/ne répond pas/)
  })

  it('cle acceptee : gardee chiffree, jamais renvoyee', async () => {
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: `  ${CLE_A} ` })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ cle: { debut: 'pv_aaaaa' }, liaisonsRetirees: 0 })
    expect(faux.recu).toEqual([`Bearer ${CLE_A}`])

    const stockee = getTestDb().prepare('SELECT cle_chiffree FROM pagevive_cles WHERE teacher_id = 1').get().cle_chiffree
    expect(stockee.startsWith('enc:')).toBe(true)
    expect(stockee).not.toContain(CLE_A)

    const info = await request(app).get('/api/pagevive/cle').set(as('prof'))
    expect(JSON.stringify(info.body)).not.toContain(CLE_A)
    expect(info.body.data.cle.debut).toBe('pv_aaaaa')
  })

  it('les promos Page vive passent par la cle enregistree, entrees mal formees ecartees', async () => {
    const res = await request(app).get('/api/pagevive/promos').set(as('prof'))
    expect(res.status).toBe(200)
    expect(faux.recu).toEqual([`Bearer ${CLE_A}`])
    expect(res.body.data.promos.map((p) => p.id)).toEqual(['pvA1', 'pvA2'])
  })

  it('sans cle : 409 et l invitation a en ajouter une', async () => {
    const res = await request(app).get('/api/pagevive/promos').set(as('profB'))
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/Intégrations/)
  })

  it('cle revoquee depuis dans Page vive : 409, a remplacer', async () => {
    faux.revoquees.add(CLE_A)
    const res = await request(app).get('/api/pagevive/promos').set(as('prof'))
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/remplace/)
  })
})

describe('liaison d une promo', () => {
  it('relie la promo 1 a une promo et un espace de la cle', async () => {
    const res = await request(app).put('/api/pagevive/liaisons/1').set(as('prof'))
      .send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
    expect(res.status).toBe(200)
    expect(res.body.data.liaison).toMatchObject({
      promoId: 1, pagevivePromoId: 'pvA1', pagevivePromoNom: 'CPI A2 2026',
      espace: 'cpi-a2', espaceTitre: 'CPI A2', enseignantNom: 'Prof Test',
    })
    const lue = await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))
    expect(lue.body.data.liaison).toMatchObject({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })

  it('espace d une autre promo Page vive, ou promo inconnue : 404', async () => {
    expect((await request(app).put('/api/pagevive/liaisons/1').set(as('prof'))
      .send({ pagevivePromoId: 'pvA1', espace: 'cpi-a1' })).status).toBe(404)
    expect((await request(app).put('/api/pagevive/liaisons/1').set(as('prof'))
      .send({ pagevivePromoId: 'pvB1', espace: 'autre' })).status).toBe(404)
  })

  it('champs manquants : 400 ; promo Cursus inexistante : 404', async () => {
    expect((await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ espace: 'cpi-a2' })).status).toBe(400)
    // L'admin passerait le controle de promo : la promo doit exister.
    const admin = jwt.sign({ id: -1, name: 'Admin', type: 'admin', promo_id: null }, JWT_SECRET)
    expect((await request(app).get('/api/pagevive/liaisons/999').set({ Authorization: `Bearer ${admin}` })).status).toBe(404)
  })

  it('un enseignant qui ne gere pas la promo n y touche pas : 403', async () => {
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('profB'))).status).toBe(403)
    expect((await request(app).put('/api/pagevive/liaisons/1').set(as('profB'))
      .send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })).status).toBe(403)
    expect((await request(app).delete('/api/pagevive/liaisons/1').set(as('profB'))).status).toBe(403)
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))).body.data.liaison).not.toBeNull()
  })

  it('une cle d un autre compte Page vive retire les liaisons qu elle n ouvre plus', async () => {
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_B })
    expect(res.status).toBe(200)
    expect(res.body.data.liaisonsRetirees).toBe(1)
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))).body.data.liaison).toBeNull()
  })

  it('remplacer la cle par une cle du meme compte garde les liaisons', async () => {
    await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
    const res = await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    expect(res.body.data.liaisonsRetirees).toBe(0)
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))).body.data.liaison).not.toBeNull()
  })

  it('delier la promo', async () => {
    const res = await request(app).delete('/api/pagevive/liaisons/1').set(as('prof'))
    expect(res.body.data).toEqual({ liaison: null })
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))).body.data.liaison).toBeNull()
  })

  it('retirer la cle retire aussi ses liaisons', async () => {
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
    const res = await request(app).delete('/api/pagevive/cle').set(as('prof'))
    expect(res.body.data).toEqual({ liaisonsRetirees: 1 })
    expect((await request(app).get('/api/pagevive/liaisons/1').set(as('prof'))).body.data.liaison).toBeNull()
    expect((await request(app).get('/api/pagevive/cle').set(as('prof'))).body.data).toEqual({ cle: null })
  })
})

// ═══════════════════════════════════════════
//  Laissez-passer (C4) : ouvrir l espace de sa promo
// ═══════════════════════════════════════════
describe('espace en prof', () => {
  const espace = (who, promoId) => request(app).get(`/api/pagevive/espace${promoId ? `?promoId=${promoId}` : ''}`).set(as(who))

  beforeAll(async () => {
    await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })

  it('l equipe de la promo recoit l adresse directe, sans laissez-passer', async () => {
    const res = await espace('prof', 1)
    expect(res.status).toBe(200)
    const site = process.env.PAGEVIVE_URL.replace(/\/$/, '')
    expect(res.body.data).toEqual({ reliee: true, espace: 'cpi-a2', espaceTitre: 'CPI A2', url: `${site}/espace/cpi-a2`, site })
    expect((await espace('ta', 1)).body.data.reliee).toBe(true)
    expect(faux.passes).toHaveLength(0)
  })

  it('reservee a l equipe : etudiant 403', async () => {
    expect((await espace('student', 1)).status).toBe(403)
  })

  it('membre de la promo seulement ; promo requise', async () => {
    expect((await espace('profB', 1)).status).toBe(403)
    expect((await espace('ta', 2)).status).toBe(403)
    expect((await espace('prof')).status).toBe(400)
  })

  it('promo non reliee : reliee false', async () => {
    getTestDb().prepare('DELETE FROM pagevive_liaisons WHERE promo_id = 1').run()
    const res = await espace('prof', 1)
    expect(res.body.data).toEqual({ reliee: false, site: expect.any(String) })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })
})

describe('laissez-passer', () => {
  const passe = (who, body = {}) => request(app).post('/api/pagevive/laissez-passer').set(as(who)).send(body)

  beforeAll(async () => {
    tok.alice = jwt.sign({ id: 2, name: 'Alice Martin', type: 'student', promo_id: 2 }, JWT_SECRET)
    // Jeton d'avant un changement de promo : il dit promo 2, la base dit promo 1.
    tok.jeanAncien = jwt.sign({ id: 1, name: 'Jean Dupont', type: 'student', promo_id: 2 }, JWT_SECRET)
    await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })

  it('un etudiant obtient l adresse de l espace de sa promo', async () => {
    const res = await passe('student')
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ reliee: true, espaceTitre: 'CPI A2', expireLe: '2026-12-04T09:04:00.000Z' })
    expect(res.body.data.url).toMatch(/\/espace\/cpi-a2\/entree\?integre=1#passe=secret$/)
    expect(res.body.data.site).toBe(process.env.PAGEVIVE_URL.replace(/\/$/, ''))
  })

  it('rien sur l eleve ne part vers Page vive', async () => {
    await passe('student')
    expect(faux.passes).toHaveLength(1)
    const { nom, headers, body } = faux.passes[0]
    expect(nom).toBe('cpi-a2')
    expect(headers.authorization).toBe(`Bearer ${CLE_A}`)
    expect(body).toEqual({})
    expect(JSON.stringify(faux.passes[0])).not.toMatch(/Jean|Dupont|jean@test/)
  })

  it('un etudiant ne choisit pas une autre promo', async () => {
    await passe('student', { promoId: 2 })
    expect(faux.passes[0].nom).toBe('cpi-a2')
  })

  it('la promo de l etudiant vient de la base, pas de son jeton', async () => {
    const res = await passe('jeanAncien')
    expect(res.body.data.reliee).toBe(true)
    expect(faux.passes[0].nom).toBe('cpi-a2')
  })

  it('promo non reliee : reliee false, sans appel a Page vive', async () => {
    const res = await passe('alice')
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ reliee: false, site: expect.any(String) })
    expect(faux.passes).toHaveLength(0)
  })

  it('equipe : promo demandee, dont il faut etre membre', async () => {
    expect((await passe('prof', { promoId: 1 })).body.data.reliee).toBe(true)
    expect((await passe('ta', { promoId: 1 })).body.data.reliee).toBe(true)
    expect((await passe('prof')).status).toBe(400)
    expect((await passe('profB', { promoId: 1 })).status).toBe(403)
    expect((await passe('ta', { promoId: 2 })).status).toBe(403)
  })

  it('cle revoquee dans Page vive : 409, liaison a renouveler', async () => {
    faux.revoquees.add(CLE_A)
    const res = await passe('student')
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/renouveler sa clé/)
  })

  it('espace supprime dans Page vive : 404', async () => {
    getTestDb().prepare("UPDATE pagevive_liaisons SET espace = 'disparu' WHERE promo_id = 1").run()
    const res = await passe('student')
    expect(res.status).toBe(404)
    getTestDb().prepare("UPDATE pagevive_liaisons SET espace = 'cpi-a2' WHERE promo_id = 1").run()
  })

  it('adresse rendue hors de Page vive : refusee (502)', async () => {
    faux.adresse = 'https://ailleurs.example/piege'
    expect((await passe('student')).status).toBe(502)
  })

  it('Page vive en panne : 502', async () => {
    faux.panne = true
    const res = await passe('student')
    expect(res.status).toBe(502)
    expect(res.body.error).toMatch(/ne répond pas/)
  })
})
// ═══════════════════════════════════════════
//  Quiz en cours (C5) : interrogation de GET /parties
// ═══════════════════════════════════════════
describe('parties en cours', () => {
  // Requis apres setupTestDb (beforeAll) : les modeles gardent le getDb du moment.
  let partieSvc
  let emis
  const io = { to: (salle) => ({ emit: (ev, data) => emis.push({ salle, ev, data }) }) }
  const RECURSIVITE = { promoId: 'pvA1', code: '482913', titre: 'Récursivité', depuis: '2026-12-04T09:02:00.000Z' }
  const lire = (who, q = '') => request(app).get(`/api/pagevive/partie${q}`).set(as(who))

  beforeAll(async () => {
    partieSvc = require('../../../server/services/pagevivePartie')
    tok.alice = jwt.sign({ id: 2, name: 'Alice Martin', type: 'student', promo_id: 2 }, JWT_SECRET)
    await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })
  beforeEach(() => { partieSvc.vider(); emis = [] })

  it('une partie de la promo reliee part dans la salle de la promo', async () => {
    faux.parties[CLE_A] = [RECURSIVITE, { promoId: 'pvA2', code: '111111', titre: 'Promo non reliee' }]
    await partieSvc.interroger(io)
    expect(emis).toEqual([{
      salle: 'promo:1',
      ev: 'pagevive:partie',
      data: { promoId: 1, partie: { code: '482913', titre: 'Récursivité', depuis: '2026-12-04T09:02:00.000Z' } },
    }])
    expect(partieSvc.partieDe(1)).toMatchObject({ code: '482913' })
    expect(partieSvc.partieDe(2)).toBeNull()
  })

  it('rien de renvoye tant que la partie ne change pas', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    emis = []
    await partieSvc.interroger(io)
    expect(emis).toEqual([])
  })

  it('la partie finie : partie null dans la salle', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    emis = []
    faux.parties[CLE_A] = []
    await partieSvc.interroger(io)
    expect(emis).toEqual([{ salle: 'promo:1', ev: 'pagevive:partie', data: { promoId: 1, partie: null } }])
    expect(partieSvc.partieDe(1)).toBeNull()
  })

  it('plusieurs parties pour la promo : la plus recente', async () => {
    faux.parties[CLE_A] = [RECURSIVITE, { ...RECURSIVITE, code: '999999', titre: 'Graphes', depuis: '2026-12-04T10:00:00.000Z' }]
    await partieSvc.interroger(io)
    expect(partieSvc.partieDe(1)).toMatchObject({ code: '999999', titre: 'Graphes' })
  })

  it('panne passagere de Page vive : la partie reste', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    emis = []
    faux.panne = true
    await partieSvc.interroger(io)
    expect(emis).toEqual([])
    expect(partieSvc.partieDe(1)).toMatchObject({ code: '482913' })
  })

  it('cle revoquee : plus de partie', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    emis = []
    faux.revoquees.add(CLE_A)
    await partieSvc.interroger(io)
    expect(emis).toEqual([{ salle: 'promo:1', ev: 'pagevive:partie', data: { promoId: 1, partie: null } }])
  })

  it('code mal forme : ecarte (il entrerait dans le chemin /jouer/)', async () => {
    faux.parties[CLE_A] = [{ ...RECURSIVITE, code: '../admin' }]
    await partieSvc.interroger(io)
    expect(emis).toEqual([])
    expect(partieSvc.partieDe(1)).toBeNull()
  })

  it('promo deliee : partie null au passage suivant', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    emis = []
    await request(app).delete('/api/pagevive/liaisons/1').set(as('prof'))
    await partieSvc.interroger(io)
    expect(emis).toEqual([{ salle: 'promo:1', ev: 'pagevive:partie', data: { promoId: 1, partie: null } }])
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })

  it('GET /partie : la partie de sa promo, pour les membres seulement', async () => {
    faux.parties[CLE_A] = [RECURSIVITE]
    await partieSvc.interroger(io)
    const etudiant = await lire('student')
    expect(etudiant.status).toBe(200)
    expect(etudiant.body.data).toEqual({
      partie: { code: '482913', titre: 'Récursivité', depuis: '2026-12-04T09:02:00.000Z' },
      site: process.env.PAGEVIVE_URL.replace(/\/$/, ''),
    })
    expect((await lire('alice')).body.data.partie).toBeNull()
    expect((await lire('alice', '?promoId=1')).body.data.partie).toBeNull()
    expect((await lire('prof', '?promoId=1')).body.data.partie).toMatchObject({ code: '482913' })
    expect((await lire('prof')).status).toBe(400)
    expect((await lire('profB', '?promoId=1')).status).toBe(403)
  })
})
// ═══════════════════════════════════════════
//  Suivi de la promo (C6) : seances et point de la semaine
// ═══════════════════════════════════════════
describe('suivi de la promo', () => {
  const suivi = (who, promoId = 1) => request(app).get(`/api/pagevive/suivi/${promoId}`).set(as(who))

  beforeAll(async () => {
    await request(app).put('/api/pagevive/cle').set(as('prof')).send({ cle: CLE_A })
    await request(app).put('/api/pagevive/liaisons/1').set(as('prof')).send({ pagevivePromoId: 'pvA1', espace: 'cpi-a2' })
  })

  it('l equipe de la promo seulement : etudiant et enseignant d une autre promo 403', async () => {
    expect((await suivi('student')).status).toBe(403)
    expect((await suivi('profB')).status).toBe(403)
    expect((await suivi('ta')).status).toBe(200)
    expect((await suivi('prof')).status).toBe(200)
  })

  it('promo non reliee : reliee false, sans appel a Page vive', async () => {
    const res = await suivi('profB', 2)
    expect(res.body.data).toEqual({ reliee: false, site: expect.any(String) })
    expect(faux.lectures).toHaveLength(0)
  })

  it('lit les 20 dernieres seances de la promo Page vive et le point de l espace, avec la cle de la liaison', async () => {
    const res = await suivi('ta')
    expect(res.body.data).toMatchObject({ reliee: true, espace: 'cpi-a2', espaceTitre: 'CPI A2', pagevivePromoNom: 'CPI A2 2026' })
    const seances = faux.lectures.find((l) => l.seances)
    expect(seances).toMatchObject({ seances: 'pvA1', limite: '20' })
    expect(seances.headers.authorization).toBe(`Bearer ${CLE_A}`)
    expect(faux.lectures.find((l) => l.point)).toEqual({ point: 'cpi-a2' })
  })

  it('seances recopiees champ par champ : aucun pseudo ni texte libre, valeurs hors bornes ecartees', async () => {
    const { seances } = (await suivi('prof')).body.data
    expect(seances).toHaveLength(2)
    expect(seances[0]).toEqual({
      date: '2026-12-01T09:12:00.000Z', titre: 'Récursivité', quizId: 'recursivite-1', participants: 18, taux: 0.72, xp: 340,
      aRevoir: [
        { enonce: 'Que renvoie f(0) ?', taux: 0.33, fausseFrequente: 'None' },
        { enonce: 'Q2', taux: 0.4, fausseFrequente: null },
        { enonce: 'Q3', taux: 0.5, fausseFrequente: null },
      ],
    })
    expect(seances[1]).toMatchObject({ titre: 'Boucles', quizId: null, taux: null, xp: null, aRevoir: [] })
    expect(JSON.stringify(seances)).not.toMatch(/Lina|Tom|triche/)
  })

  it('point de la semaine : totaux et nuages, jamais les phrases', async () => {
    const { point } = (await suivi('prof')).body.data
    expect(point).toEqual({
      titre: 'Point de la semaine 48',
      closLe: '2026-11-28T16:40:00.000Z',
      telephones: 17,
      meteo: { crans: ['Très bien', 'Bien', 'Bof', 'Difficile'], totaux: [5, 8, 3, 1] },
      nuage: [{ mot: 'récursivité', nombre: 6 }, { mot: 'exemples', nombre: 2 }],
      duJour: [
        { question: "Qu'est-ce qui t'a le plus servi ?", nuage: [{ mot: 'exemples', nombre: 4 }] },
        { question: 'Le rythme ?', nuage: [], options: ['Lent', 'Bien', 'Rapide'], totaux: [2, 10, 5] },
      ],
    })
    expect(JSON.stringify(point)).not.toMatch(/Lina|Tom|merci/)
  })

  it('meteo mal formee : ecartee ; pas de point : null', async () => {
    faux.point = { ...POINT, meteo: { crans: ['A', 'B'], totaux: [1] } }
    expect((await suivi('prof')).body.data.point.meteo).toBeNull()
    faux.point = null
    expect((await suivi('prof')).body.data.point).toBeNull()
  })

  it('cle revoquee : 409 ; Page vive en panne : 502', async () => {
    faux.revoquees.add(CLE_A)
    expect((await suivi('prof')).status).toBe(409)
    faux.revoquees.clear()
    faux.panne = true
    expect((await suivi('prof')).status).toBe(502)
  })
})
