// ─── Fuites de donnees entre utilisateurs (audit, severite haute) ────────────
//
//  #4 messages directs : un camarade lisait la boite DM d'un autre ;
//  #5 notes : rendus, suivi et profils exposaient les notes de la promo ;
//  #6 canaux : envoi hors de sa promo, canaux prives lisibles et ecrits par
//     tous ; reactions des autres ecrasables.
//
// Les messages sont crees par l'API pour que le scenario reste valable quelle
// que soit la structure de la table.
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

let app
const tok = {}
const ids = {}

function as(who) {
  return { Authorization: `Bearer ${tok[who]}` }
}

async function send(who, body) {
  const res = await request(app).post('/api/messages').set(as(who)).send(body)
  expect(res.status).toBe(200)
  return res.body.data.id
}

function contents(res) {
  const rows = Array.isArray(res.body.data) ? res.body.data : res.body.data.results
  return rows.map((m) => m.content).sort()
}

beforeAll(async () => {
  setupTestDb()
  const db = getTestDb()
  db.exec(`
    INSERT OR IGNORE INTO promotions (id, name, color) VALUES (2, 'Promo B', '#E74C3C');
    INSERT OR IGNORE INTO channels (id, promo_id, name, type) VALUES (10, 2, 'promo2-general', 'chat');
    INSERT OR IGNORE INTO channels (id, promo_id, name, type, is_private, members)
      VALUES (30, 1, 'projet-secret', 'chat', 1, '[1]');
  `)
  const addStudent = db.prepare(
    `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
     VALUES (?, ?, ?, ?, ?, 'hash', 0)`
  )
  addStudent.run(2, 2, 'Alice Martin', 'alice@test.fr', 'AM')
  addStudent.run(3, 1, 'Marie Curie', 'marie@test.fr', 'MC')
  addStudent.run(4, 1, 'Paul Durand', 'paul@test.fr', 'PD')

  // Devoirs : un publie note pour Jean, un brouillon, un d'une autre promo.
  db.exec(`
    INSERT INTO travaux (id, promo_id, channel_id, title, deadline, type, published)
      VALUES (1, 1, 1, 'TP note', '2030-01-01', 'livrable', 1),
             (2, 1, 1, 'Brouillon', '2030-02-01', 'livrable', 0),
             (3, 2, 10, 'TP promo B', '2030-01-01', 'livrable', 1);
    INSERT INTO depots (travail_id, student_id, file_name, file_path, note, feedback)
      VALUES (1, 1, 'rendu.pdf', '/uploads/rendu.pdf', 8, 'A retravailler');
  `)

  tok.jean    = jwt.sign({ id: 1, name: 'Jean Dupont',  type: 'student', promo_id: 1 }, JWT_SECRET)
  tok.alice   = jwt.sign({ id: 2, name: 'Alice Martin', type: 'student', promo_id: 2 }, JWT_SECRET)
  tok.marie   = jwt.sign({ id: 3, name: 'Marie Curie',  type: 'student', promo_id: 1 }, JWT_SECRET)
  tok.paul    = jwt.sign({ id: 4, name: 'Paul Durand',  type: 'student', promo_id: 1 }, JWT_SECRET)
  tok.teacher = jwt.sign({ id: -1, name: 'Prof Test',   type: 'teacher', promo_id: null }, JWT_SECRET)

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  const auth = require('../../../server/middleware/auth')
  app.use('/api/messages/scheduled', auth, require('../../../server/routes/scheduled'))
  app.use('/api/messages', auth, require('../../../server/routes/messages'))
  app.use('/api/bookmarks', auth, require('../../../server/routes/bookmarks'))
  app.use('/api/promotions', auth, require('../../../server/routes/promotions'))
  app.use('/api/assignments', auth, require('../../../server/routes/assignments'))
  app.use('/api/students', auth, require('../../../server/routes/students'))

  // La boite DM de Jean (id 1) contient trois conversations.
  ids.jeanToProf  = await send('jean', { dmStudentId: 1, dmPeerId: -1, content: 'Jean au prof : confidentiel' })
  ids.profToJean  = await send('teacher', { dmStudentId: 1, dmPeerId: -1, content: 'Prof a Jean' })
  ids.jeanToMarie = await send('jean', { dmStudentId: 1, dmPeerId: 3, content: 'Jean a Marie' })
  ids.paulToJean  = await send('paul', { dmStudentId: 4, dmPeerId: 1, content: 'Paul a Jean' })
  ids.secret      = await send('jean', { channelId: 30, content: 'Canal prive : sujet sensible' })
  ids.general     = await send('jean', { channelId: 1, content: 'Bonjour la promo' })
})

afterAll(() => teardownTestDb())

// ═══════════════════════════════════════════
//  #4 Messages directs
// ═══════════════════════════════════════════
describe('DM : un camarade dans la boite de Jean', () => {
  it('ne lit que sa propre conversation (historique complet)', async () => {
    const res = await request(app).get('/api/messages/dm/1').set(as('marie'))
    expect(res.status).toBe(200)
    expect(contents(res)).toEqual(['Jean a Marie'])
  })

  it('ne choisit pas un autre interlocuteur avec ?peer', async () => {
    const res = await request(app).get('/api/messages/dm/1/page?peer=4').set(as('marie'))
    expect(res.status).toBe(200)
    expect(contents(res)).toEqual(['Jean a Marie'])
  })

  it('ne trouve rien d autre par la recherche', async () => {
    const res = await request(app).get('/api/messages/dm/1/search?q=Jean').set(as('marie'))
    expect(res.status).toBe(200)
    expect(contents(res)).toEqual(['Jean a Marie'])
  })

  it('ne liste pas les contacts de Jean (403)', async () => {
    const res = await request(app).get('/api/messages/dm-contacts/1').set(as('marie'))
    expect(res.status).toBe(403)
  })

  it('voit Jean dans ses propres contacts, avec l apercu de leur seule conversation', async () => {
    const res = await request(app).get('/api/messages/dm-contacts/3').set(as('marie'))
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]).toMatchObject({ author_id: 1, last_message_preview: 'Jean a Marie' })
  })

  it('ne met pas en signet un message d une autre conversation (403)', async () => {
    const res = await request(app).post('/api/bookmarks').set(as('marie')).send({ messageId: ids.jeanToProf })
    expect(res.status).toBe(403)
  })

  it('ne signale pas un message qu elle ne peut pas lire (403)', async () => {
    const res = await request(app).post(`/api/messages/${ids.jeanToProf}/report`).set(as('marie')).send({ reason: 'spam' })
    expect(res.status).toBe(403)
  })

  it('reagit a un message de sa conversation, pas aux autres', async () => {
    const mine = await request(app).post('/api/messages/reactions').set(as('marie'))
      .send({ msgId: ids.jeanToMarie, reactionsJson: JSON.stringify({ thumb: { count: 1, users: ['Marie Curie'] } }) })
    expect(mine.status).toBe(200)
    const other = await request(app).post('/api/messages/reactions').set(as('marie'))
      .send({ msgId: ids.jeanToProf, reactionsJson: '{}' })
    expect(other.status).toBe(403)
  })
})

describe('DM : conversations separees pour le proprietaire et l enseignant', () => {
  it('Jean, avec le prof, ne voit pas ses messages a Marie', async () => {
    const res = await request(app).get('/api/messages/dm/1/page?peer=-1').set(as('jean'))
    expect(contents(res)).toEqual(['Jean au prof : confidentiel', 'Prof a Jean'])
  })

  it('l enseignant ne peut pas se faire passer pour un autre interlocuteur', async () => {
    const id = await send('teacher', { dmStudentId: 3, dmPeerId: 1, content: 'Prof a Marie' })
    const row = getTestDb().prepare('SELECT dm_peer_id FROM messages WHERE id = ?').get(id)
    expect(row.dm_peer_id).toBe(-1)
  })

  it('un etudiant n ecrit pas a un enseignant inexistant (404)', async () => {
    const res = await request(app).post('/api/messages').set(as('marie'))
      .send({ dmStudentId: 3, dmPeerId: -999, content: 'Allo ?' })
    expect(res.status).toBe(404)
  })
})

// ═══════════════════════════════════════════
//  #6 Canaux : promo et canaux prives
// ═══════════════════════════════════════════
describe('Canaux : ecriture', () => {
  it('pas de message dans le canal d une autre promo (403)', async () => {
    const res = await request(app).post('/api/messages').set(as('jean'))
      .send({ channelId: 10, content: 'Intrusion promo B', promoId: 1 })
    expect(res.status).toBe(403)
  })

  it('pas de message dans un canal prive dont on n est pas membre (403)', async () => {
    const res = await request(app).post('/api/messages').set(as('marie'))
      .send({ channelId: 30, content: 'Je m invite' })
    expect(res.status).toBe(403)
  })

  it('pas de message programme hors de ses canaux (403)', async () => {
    const sendAt = new Date(Date.now() + 3_600_000).toISOString()
    for (const channelId of [10, 30]) {
      const res = await request(app).post('/api/messages/scheduled').set(as('marie'))
        .send({ channelId, content: 'Plus tard', sendAt })
      expect(res.status).toBe(403)
    }
  })
})

describe('Canaux prives : lecture', () => {
  it('un non-membre ne lit ni messages, ni page, ni epingles, ni recherche (403)', async () => {
    for (const url of [
      '/api/messages/channel/30',
      '/api/messages/channel/30/page',
      '/api/messages/pinned/30',
      '/api/messages/search?channelId=30&q=sujet',
    ]) {
      const res = await request(app).get(url).set(as('marie'))
      expect(res.status).toBe(403)
    }
  })

  it('le membre lit son canal', async () => {
    const res = await request(app).get('/api/messages/channel/30').set(as('jean'))
    expect(res.status).toBe(200)
    expect(contents(res)).toContain('Canal prive : sujet sensible')
  })

  it('la liste des canaux ne montre le canal prive qu a ses membres', async () => {
    const marie = await request(app).get('/api/promotions/1/channels').set(as('marie'))
    expect(marie.body.data.map((c) => c.id)).not.toContain(30)
    const jean = await request(app).get('/api/promotions/1/channels').set(as('jean'))
    expect(jean.body.data.map((c) => c.id)).toContain(30)
  })

  it('la recherche globale n expose pas le canal prive', async () => {
    const res = await request(app).post('/api/messages/search-all').set(as('marie')).send({ query: 'sensible' })
    expect(res.status).toBe(200)
    expect(res.body.data.map((m) => m.channel_id)).not.toContain(30)
  })

  it('pas de signet sur un message du canal prive (403)', async () => {
    const res = await request(app).post('/api/bookmarks').set(as('marie')).send({ messageId: ids.secret })
    expect(res.status).toBe(403)
  })
})

describe('Reactions : chacun ne modifie que la sienne', () => {
  it('le JSON envoye par un autre n efface pas la reaction de Jean', async () => {
    await request(app).post('/api/messages/reactions').set(as('jean'))
      .send({ msgId: ids.general, reactionsJson: JSON.stringify({ heart: { count: 1, users: ['Jean Dupont'] } }) })
    const res = await request(app).post('/api/messages/reactions').set(as('marie'))
      .send({ msgId: ids.general, reactionsJson: JSON.stringify({ fire: { count: 40, users: ['Marie Curie', 'Jean Dupont'] } }) })
    expect(res.status).toBe(200)
    const stored = JSON.parse(getTestDb().prepare('SELECT reactions FROM messages WHERE id = ?').get(ids.general).reactions)
    expect(stored).toEqual({
      heart: { count: 1, users: ['Jean Dupont'] },
      fire: { count: 1, users: ['Marie Curie'] },
    })
  })
})

// ═══════════════════════════════════════════
//  #5 Notes
// ═══════════════════════════════════════════
describe('Notes : rendus, suivi, profils', () => {
  it('le suivi d un devoir est reserve a l equipe (403 etudiant, 200 enseignant)', async () => {
    const student = await request(app).get('/api/assignments/1/suivi').set(as('marie'))
    expect(student.status).toBe(403)
    const teacher = await request(app).get('/api/assignments/1/suivi').set(as('teacher'))
    expect(teacher.status).toBe(200)
  })

  it('le profil d un camarade ne contient pas ses notes', async () => {
    const res = await request(app).get('/api/students/1/profile').set(as('marie'))
    expect(res.status).toBe(200)
    expect(res.body.data.student.name).toBe('Jean Dupont')
    expect(res.body.data.travaux).toEqual([])
    expect(JSON.stringify(res.body.data)).not.toContain('retravailler')
  })

  it('son propre profil garde ses notes', async () => {
    const res = await request(app).get('/api/students/1/profile').set(as('jean'))
    expect(res.body.data.travaux.find((t) => t.id === 1).note).toBe(8)
  })

  it('le Gantt etudiant se limite aux devoirs publies de sa promo, meme sans promoId', async () => {
    const res = await request(app).get('/api/assignments/gantt').set(as('marie'))
    expect(res.status).toBe(200)
    expect(res.body.data.map((t) => t.id)).toEqual([1])
  })

  it('le Gantt etudiant refuse le canal d une autre promo (403)', async () => {
    const res = await request(app).get('/api/assignments/gantt?promoId=1&channelId=10').set(as('marie'))
    expect(res.status).toBe(403)
  })
})

// ═══════════════════════════════════════════
//  Fichiers deposes (scope /uploads)
// ═══════════════════════════════════════════
describe('Fichiers : depots et pieces jointes DM', () => {
  let canAccessUpload, recordUpload

  beforeAll(() => {
    ({ canAccessUpload, recordUpload } = require('../../../server/db/models/uploads'))
    const db = getTestDb()
    db.exec(`
      INSERT OR IGNORE INTO groups (id, promo_id, name) VALUES (5, 1, 'Equipe');
      INSERT OR IGNORE INTO group_members (group_id, student_id) VALUES (5, 1), (5, 4);
      INSERT INTO travaux (id, promo_id, group_id, title, deadline, type) VALUES (9, 1, 5, 'Projet', '2030-03-01', 'livrable');
    `)
    recordUpload({ filename: 'solo.pdf',   ownerId: 1,  ownerType: 'student', kind: 'depot', travailId: 1 })
    recordUpload({ filename: 'groupe.pdf', ownerId: 1,  ownerType: 'student', kind: 'depot', travailId: 9 })
    recordUpload({ filename: 'dm.pdf',     ownerId: -3, ownerType: 'teacher', kind: 'dm-attachment', dmPeerId: 1 })
  })

  const user = (id, type = 'student', promo_id = 1) => ({ id, type, promo_id })

  it('un depot individuel n est lisible que de son auteur et de l equipe', () => {
    expect(canAccessUpload(user(1), 'solo.pdf')).toBe(true)
    expect(canAccessUpload(user(3), 'solo.pdf')).toBe(false)
    expect(canAccessUpload(user(-1, 'teacher', null), 'solo.pdf')).toBe(true)
  })

  it('un depot de groupe est lisible des membres du groupe seulement', () => {
    expect(canAccessUpload(user(4), 'groupe.pdf')).toBe(true)
    expect(canAccessUpload(user(3), 'groupe.pdf')).toBe(false)
  })

  it('une piece jointe DM ne s ouvre pas a l etudiant de meme numero que l enseignant', () => {
    // Enseignant -3, interlocuteur l'etudiant 1 : l'etudiant 3 n'y a pas acces.
    expect(canAccessUpload(user(1), 'dm.pdf')).toBe(true)
    expect(canAccessUpload(user(3), 'dm.pdf')).toBe(false)
  })
})

describe('Diffusion socket des canaux', () => {
  it('un canal prive ne diffuse qu a ses membres et a l equipe', () => {
    const { channelRooms } = require('../../../server/utils/access')
    expect(channelRooms({ promo_id: 1, is_private: 0, members: null })).toEqual(['promo:1'])
    expect(channelRooms({ promo_id: 1, is_private: 1, members: '[1,4]' })).toEqual(['user:1', 'user:4', 'staff'])
  })
})
