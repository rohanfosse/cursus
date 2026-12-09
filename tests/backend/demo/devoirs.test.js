/**
 * Coherence des chiffres de la demo cote prof (server/routes/demo/devoirs.js).
 *
 * Le tableau de bord prof croise trois routes : la frise (gantt), les rendus
 * et l'echeancier (teacher-schedule). Avant, l'echeancier tombait sur le
 * fallback (liste vide) et la carte multi-promo affichait "22 a noter" a cote
 * d'une tuile "0 a noter" ; les deux promos montraient aussi les memes
 * chiffres, le filtre promoId etant ignore.
 */
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'

const request = require('supertest')
const express = require('express')
const { attendDepot } = require('../../../server/routes/demo/devoirs')

function buildApp() {
  const app = express()
  app.use(express.json())
  app.set('jwtSecret', process.env.JWT_SECRET)
  app.use('/api/demo', require('../../../server/routes/demo'))
  return app
}

describe('attendDepot', () => {
  it('suit la regle de createTravail : pas de depot pour les evenements en salle', () => {
    expect(attendDepot('cctl')).toBe(0)
    expect(attendDepot('soutenance')).toBe(0)
    expect(attendDepot('etude_de_cas')).toBe(0)
    expect(attendDepot('livrable')).toBe(1)
    expect(attendDepot('memoire')).toBe(1)
  })
})

describe('Demo prof : gantt, rendus et echeancier', () => {
  const app = buildApp()
  let auth
  let promos

  const get = (url) => request(app).get(`/api/demo${url}`).set('Authorization', auth)

  beforeAll(async () => {
    const res = await request(app).post('/api/demo/start').send({ role: 'teacher' })
    auth = `Bearer ${res.body.data.token}`
    promos = (await get('/promotions')).body.data
  })

  it('le compteur "a noter" est le meme dans les rendus et dans l\'echeancier', async () => {
    const parPromo = await Promise.all(promos.map(p => get(`/assignments/rendus?promoId=${p.id}`)))
    const aNoterRendus = parPromo
      .flatMap(r => r.body.data)
      .filter(r => r.note == null).length

    const sched = await get('/assignments/teacher-schedule')
    expect(sched.status).toBe(200)
    expect(sched.body._demoFallback).toBeUndefined()
    expect(sched.body.data.aNoter).toHaveLength(aNoterRendus)
    expect(aNoterRendus).toBeGreaterThan(0)
  })

  it('le filtre promoId est respecte (la promo sans devoirs reste vide)', async () => {
    const [licence, master] = promos
    const gL = (await get(`/assignments/gantt?promoId=${licence.id}`)).body.data
    const gM = (await get(`/assignments/gantt?promoId=${master.id}`)).body.data
    expect(gL.length).toBeGreaterThan(0)
    expect(gL.every(r => r.promo_id === licence.id)).toBe(true)
    expect(gM).toEqual([])
    expect((await get(`/assignments/rendus?promoId=${master.id}`)).body.data).toEqual([])
  })

  it('les CCTL et soutenances n\'attendent pas de rendu et n\'en ont pas', async () => {
    const gantt = (await get('/assignments/gantt')).body.data
    const evenements = gantt.filter(r => ['cctl', 'soutenance'].includes(r.type))
    expect(evenements.length).toBeGreaterThan(0)
    for (const r of evenements) {
      expect(r.requires_submission).toBe(0)
      expect(r.depots_count).toBe(0)
    }
    const rendus = (await get('/assignments/rendus')).body.data
    const idsEvenements = new Set(evenements.map(r => r.id))
    expect(rendus.some(r => idsEvenements.has(r.travail_id))).toBe(false)
  })

  it('depots_count de la frise correspond aux rendus de chaque devoir', async () => {
    const gantt = (await get('/assignments/gantt')).body.data
    const rendus = (await get('/assignments/rendus')).body.data
    for (const row of gantt) {
      const n = rendus.filter(r => r.travail_id === row.id).length
      // Les rendus simules progressent avec le temps : jamais moins qu'avant.
      expect(n).toBeGreaterThanOrEqual(row.depots_count)
    }
  })

  it('aucune date de debut inventee (elle creait un faux evenement dans l\'agenda)', async () => {
    const gantt = (await get('/assignments/gantt')).body.data
    expect(gantt.every(r => r.start_date === null)).toBe(true)
  })

  it('l\'echeancier liste les examens a venir comme jalons', async () => {
    const { jalons } = (await get('/assignments/teacher-schedule')).body.data
    expect(jalons.length).toBeGreaterThan(0)
    expect(jalons.every(j => j.requires_submission === 0)).toBe(true)
  })
})

describe('Demo etudiant : requires_submission', () => {
  const app = buildApp()

  it('les soutenances n\'attendent pas de depot (comme les CCTL)', async () => {
    const start = await request(app).post('/api/demo/start').send({ role: 'student' })
    const { token, currentUser } = start.body.data
    const res = await request(app)
      .get(`/api/demo/students/${currentUser.id}/assignments`)
      .set('Authorization', `Bearer ${token}`)
    const parType = Object.fromEntries(res.body.data.map(d => [d.type, d.requires_submission]))
    expect(parType.cctl).toBe(0)
    expect(parType.soutenance).toBe(0)
    expect(parType.livrable).toBe(1)
  })
})
