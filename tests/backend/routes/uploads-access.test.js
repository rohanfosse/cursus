// ─── Acces aux fichiers servis sous /uploads ────────────────────────────────
//
// Avant : les <img src> et liens portaient `?token=<jeton de session>`, que le
// serveur refusait (401 meme pour l'auteur), et aucun envoi ne declarait de
// portee (fichier lisible par son seul auteur). Maintenant : jeton de fichier
// court en `?ft=`, portee declaree a l'envoi, regles de lecture par portee.
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const express = require('express')
const request = require('supertest')
const jwt     = require('jsonwebtoken')
const path    = require('path')
const fs      = require('fs')
const os      = require('os')
const crypto  = require('crypto')
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')
const { JWT_SECRET } = require('../helpers/fixtures')

let app, root, uploadDir
let uploadsModel, signFileToken
const tok = {}
const users = {
  jean:   { id: 1,  name: 'Jean Dupont',  type: 'student', promo_id: 1 },
  marie:  { id: 3,  name: 'Marie Curie',  type: 'student', promo_id: 1 },
  paul:   { id: 4,  name: 'Paul Durand',  type: 'student', promo_id: 1 },
  alice:  { id: 2,  name: 'Alice Martin', type: 'student', promo_id: 2 },
  prof:   { id: -1, name: 'Prof Test',    type: 'teacher', promo_id: null },
  ta:     { id: -2, name: 'Assistant TA', type: 'ta',      promo_id: null },
  profB:  { id: -3, name: 'Prof B',       type: 'teacher', promo_id: null },
  admin:  { id: -4, name: 'Admin',        type: 'admin',   promo_id: null },
}

function bearer(who) { return { Authorization: `Bearer ${tok[who]}` } }
function ft(who) { return signFileToken(users[who], JWT_SECRET).token }

/** Ecrit un fichier dans le dossier servi et, si scope est donne, sa ligne uploads. */
function putFile(name, owner, scope) {
  fs.writeFileSync(path.join(uploadDir, name), `contenu de ${name}`)
  if (scope) {
    uploadsModel.recordUpload({ filename: name, ownerId: users[owner].id, ownerType: users[owner].type, ...scope })
  }
  return name
}

function can(who, filename) {
  return uploadsModel.canAccessUpload(users[who], filename)
}

beforeAll(() => {
  setupTestDb()
  const db = getTestDb()
  db.exec(`
    INSERT OR IGNORE INTO promotions (id, name, color) VALUES (2, 'Promo B', '#E74C3C');
    INSERT OR IGNORE INTO channels (id, promo_id, name, type) VALUES (10, 2, 'promo2-general', 'chat');
    INSERT OR IGNORE INTO channels (id, promo_id, name, type, is_private, members)
      VALUES (30, 1, 'projet-secret', 'chat', 1, '[1]');
    -- Enseignant 2 : l intervenant du schema de depart.
    INSERT INTO teachers (id, name, email, password, role) VALUES
      (3, 'Prof B', 'profb@test.fr', 'hash', 'teacher'),
      (4, 'Admin', 'admin@test.fr', 'hash', 'admin');
    INSERT INTO teacher_promos (teacher_id, promo_id) VALUES (3, 2);
    INSERT INTO projects (id, promo_id, name, created_by) VALUES (1, 1, 'Projet P1', 1);
    INSERT INTO teacher_projects (teacher_id, project_id) VALUES (2, 1);
    INSERT INTO groups (id, promo_id, name) VALUES (1, 1, 'Groupe A');
  `)
  const addStudent = db.prepare(
    `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
     VALUES (?, ?, ?, ?, ?, 'hash', 0)`
  )
  addStudent.run(2, 2, 'Alice Martin', 'alice@test.fr', 'AM')
  addStudent.run(3, 1, 'Marie Curie', 'marie@test.fr', 'MC')
  addStudent.run(4, 1, 'Paul Durand', 'paul@test.fr', 'PD')
  db.exec(`
    INSERT INTO group_members (group_id, student_id) VALUES (1, 1), (1, 4);
    INSERT INTO travaux (id, promo_id, channel_id, title, deadline, type, published, group_id) VALUES
      (1, 1, 1, 'TP individuel', '2030-01-01', 'livrable', 1, NULL),
      (5, 1, 1, 'TP de groupe',  '2030-01-01', 'livrable', 1, 1);
  `)

  for (const [who, u] of Object.entries(users)) tok[who] = jwt.sign(u, JWT_SECRET)

  root = fs.mkdtempSync(path.join(os.tmpdir(), 'cursus-uploads-'))
  process.env.UPLOAD_DIR = root
  uploadDir = path.join(root, 'uploads')
  delete require.cache[require.resolve('../../../server/routes/files')]

  uploadsModel  = require('../../../server/db/models/uploads')
  signFileToken = require('../../../server/utils/authToken').signFileToken

  app = express()
  app.use(express.json())
  app.set('jwtSecret', JWT_SECRET)
  const auth = require('../../../server/middleware/auth')
  app.use('/api/files', auth, require('../../../server/routes/files'))
  app.use('/uploads', require('../../../server/middleware/uploadsAuth')(JWT_SECRET), express.static(uploadDir))
}, 30_000)

afterAll(() => {
  teardownTestDb()
  delete process.env.UPLOAD_DIR
  if (root) fs.rmSync(root, { recursive: true, force: true })
})

// ═══════════════════════════════════════════
//  Authentification des adresses /uploads
// ═══════════════════════════════════════════
describe('GET /uploads : authentification', () => {
  let file
  beforeAll(() => { file = putFile('1700000000000_aaaaaa_rapport.pdf', 'jean', { kind: 'attachment' }) })

  it('auteur avec ?ft= : 200 et le contenu du fichier', async () => {
    const res = await request(app).get(`/uploads/${file}?ft=${ft('jean')}`)
    expect(res.status).toBe(200)
    expect(res.text ?? res.body.toString()).toContain('contenu de')
  })

  it('auteur avec l en-tete de session : 200', async () => {
    const res = await request(app).get(`/uploads/${file}`).set(bearer('jean'))
    expect(res.status).toBe(200)
  })

  it('sans jeton : 401', async () => {
    expect((await request(app).get(`/uploads/${file}`)).status).toBe(401)
  })

  it('jeton de session dans l adresse (?ft= ou ancien ?token=) : 401', async () => {
    expect((await request(app).get(`/uploads/${file}?ft=${tok.jean}`)).status).toBe(401)
    expect((await request(app).get(`/uploads/${file}?token=${tok.jean}`)).status).toBe(401)
  })

  it('jeton de fichier en en-tete : 401', async () => {
    const res = await request(app).get(`/uploads/${file}`).set({ Authorization: `Bearer ${ft('jean')}` })
    expect(res.status).toBe(401)
  })

  it('jeton de fichier expire : 401', async () => {
    const fileSecret = crypto.createHmac('sha256', JWT_SECRET).update('cursus:file-token:v1').digest('hex')
    const expired = jwt.sign({ ...users.jean, scope: 'files', exp: Math.floor(Date.now() / 1000) - 10 }, fileSecret)
    expect((await request(app).get(`/uploads/${file}?ft=${expired}`)).status).toBe(401)
  })

  it('jeton de portee "files" signe avec le secret de session : 401', async () => {
    const forged = jwt.sign({ ...users.jean, scope: 'files' }, JWT_SECRET)
    expect((await request(app).get(`/uploads/${file}?ft=${forged}`)).status).toBe(401)
  })

  it('jeton signe avec le secret de fichier mais sans portee : 401', async () => {
    const fileSecret = crypto.createHmac('sha256', JWT_SECRET).update('cursus:file-token:v1').digest('hex')
    const noScope = jwt.sign(users.jean, fileSecret)
    expect((await request(app).get(`/uploads/${file}?ft=${noScope}`)).status).toBe(401)
  })

  it('un camarade avec un jeton valide, fichier sans portee : 403', async () => {
    expect((await request(app).get(`/uploads/${file}?ft=${ft('marie')}`)).status).toBe(403)
  })

  it('fichier sans ligne dans uploads (ancien) : lisible par tout connecte', async () => {
    const legacy = putFile('1600000000000_bbbbbb_ancien.pdf', 'jean', null)
    expect((await request(app).get(`/uploads/${legacy}?ft=${ft('alice')}`)).status).toBe(200)
  })
})

// ═══════════════════════════════════════════
//  GET /api/files/token
// ═══════════════════════════════════════════
describe('GET /api/files/token', () => {
  it('donne un jeton de fichier d une heure, au nom de l utilisateur', async () => {
    const before = Date.now()
    const res = await request(app).get('/api/files/token').set(bearer('marie'))
    expect(res.status).toBe(200)
    const { token, expiresAt } = res.body.data
    expect(expiresAt).toBeGreaterThanOrEqual(before + 3600_000 - 1000)
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 3600_000 + 1000)
    const payload = require('../../../server/utils/authToken').verifyFileToken(token, JWT_SECRET)
    expect(payload).toMatchObject({ id: 3, type: 'student', promo_id: 1, scope: 'files' })
    expect(payload.name).toBeUndefined()
  })

  it('le jeton de fichier n ouvre pas l API : 401', async () => {
    const res = await request(app).get('/api/files/token').set({ Authorization: `Bearer ${ft('marie')}` })
    expect(res.status).toBe(401)
  })

  it('sans session : 401', async () => {
    expect((await request(app).get('/api/files/token')).status).toBe(401)
  })
})

// ═══════════════════════════════════════════
//  Portee declaree a l envoi, et apres coup
// ═══════════════════════════════════════════
describe('portee des fichiers envoyes', () => {
  it('piece jointe de canal : la promo la lit, une autre promo non', async () => {
    const up = await request(app).post('/api/files/upload').set(bearer('jean'))
      .field('kind', 'message-attachment').field('channelId', '1')
      .attach('file', Buffer.from('pj canal'), 'schema.png')
    expect(up.status).toBe(200)
    const url = up.body.data
    expect(uploadsModel.getUpload(url.split('/').pop())).toMatchObject({ kind: 'message-attachment', channel_id: 1 })
    expect((await request(app).get(`${url}?ft=${ft('marie')}`)).status).toBe(200)
    expect((await request(app).get(`${url}?ft=${ft('alice')}`)).status).toBe(403)
  })

  it('rendu : le camarade ne le lit pas, l enseignant de la promo oui', async () => {
    const up = await request(app).post('/api/files/upload').set(bearer('jean'))
      .field('kind', 'depot').field('travailId', '1')
      .attach('file', Buffer.from('rendu'), 'rendu.pdf')
    const url = up.body.data
    expect((await request(app).get(`${url}?ft=${ft('marie')}`)).status).toBe(403)
    expect((await request(app).get(`${url}?ft=${ft('prof')}`)).status).toBe(200)
  })

  describe('POST /api/files/scope', () => {
    let url
    beforeEach(async () => {
      const up = await request(app).post('/api/files/upload').set(bearer('jean'))
        .attach('file', Buffer.from('doc'), 'support.pdf')
      url = up.body.data
    })

    it('l auteur fixe la portee : le fichier devient lisible par la promo', async () => {
      expect((await request(app).get(`${url}?ft=${ft('marie')}`)).status).toBe(403)
      const res = await request(app).post('/api/files/scope').set(bearer('jean'))
        .send({ url: `https://cursus.example${url}?ft=old`, kind: 'document', promoId: 1 })
      expect(res.status).toBe(200)
      expect((await request(app).get(`${url}?ft=${ft('marie')}`)).status).toBe(200)
      expect((await request(app).get(`${url}?ft=${ft('alice')}`)).status).toBe(403)
    })

    it('un autre utilisateur ne peut pas la fixer : 403', async () => {
      const res = await request(app).post('/api/files/scope').set(bearer('marie'))
        .send({ url, kind: 'document', promoId: 1 })
      expect(res.status).toBe(403)
      expect(uploadsModel.getUpload(url.split('/').pop())).toMatchObject({ kind: 'attachment', promo_id: null })
    })

    it('l enseignant de meme numero que l auteur etudiant non plus : 403', async () => {
      const res = await request(app).post('/api/files/scope').set(bearer('prof'))
        .send({ url, kind: 'document', promoId: 1 })
      expect(res.status).toBe(403)
    })

    it('fichier inconnu ou adresse invalide : 404', async () => {
      expect((await request(app).post('/api/files/scope').set(bearer('jean'))
        .send({ url: '/uploads/inconnu.pdf', kind: 'document' })).status).toBe(404)
      expect((await request(app).post('/api/files/scope').set(bearer('jean'))
        .send({ url: 'https://ailleurs.example/x.pdf' })).status).toBe(404)
    })
  })
})

// ═══════════════════════════════════════════
//  Regles de lecture par portee
// ═══════════════════════════════════════════
describe('canAccessUpload : qui lit quoi', () => {
  it('canal public : sa promo et son equipe', () => {
    putFile('c-public.png', 'jean', { kind: 'message-attachment', channelId: 1 })
    expect(can('marie', 'c-public.png')).toBe(true)
    expect(can('prof', 'c-public.png')).toBe(true)
    expect(can('ta', 'c-public.png')).toBe(true)
    expect(can('alice', 'c-public.png')).toBe(false)
    expect(can('profB', 'c-public.png')).toBe(false)
  })

  it('canal prive : ses membres et l equipe, pas le reste de la promo', () => {
    putFile('c-prive.png', 'prof', { kind: 'message-attachment', channelId: 30 })
    expect(can('jean', 'c-prive.png')).toBe(true)
    expect(can('marie', 'c-prive.png')).toBe(false)
    expect(can('ta', 'c-prive.png')).toBe(true)
  })

  it('document de promo : la promo et son equipe', () => {
    putFile('d-promo.pdf', 'prof', { kind: 'document', promoId: 1 })
    expect(can('marie', 'd-promo.pdf')).toBe(true)
    expect(can('ta', 'd-promo.pdf')).toBe(true)
    expect(can('alice', 'd-promo.pdf')).toBe(false)
    expect(can('profB', 'd-promo.pdf')).toBe(false)
  })

  it('ressource d un devoir : toute la promo du devoir', () => {
    putFile('r-devoir.pdf', 'prof', { kind: 'document', travailId: 1 })
    expect(can('marie', 'r-devoir.pdf')).toBe(true)
    expect(can('alice', 'r-devoir.pdf')).toBe(false)
    expect(can('profB', 'r-devoir.pdf')).toBe(false)
  })

  it('rendu individuel : son auteur et l equipe seulement', () => {
    putFile('rendu-indiv.pdf', 'jean', { kind: 'depot', travailId: 1 })
    expect(can('jean', 'rendu-indiv.pdf')).toBe(true)
    expect(can('prof', 'rendu-indiv.pdf')).toBe(true)
    expect(can('ta', 'rendu-indiv.pdf')).toBe(true)
    expect(can('marie', 'rendu-indiv.pdf')).toBe(false)
    expect(can('profB', 'rendu-indiv.pdf')).toBe(false)
  })

  it('rendu de groupe : les membres du groupe, pas les autres', () => {
    putFile('rendu-groupe.pdf', 'jean', { kind: 'depot', travailId: 5 })
    expect(can('paul', 'rendu-groupe.pdf')).toBe(true)
    expect(can('marie', 'rendu-groupe.pdf')).toBe(false)
  })

  it('piece jointe de DM : l interlocuteur et l equipe de la promo de l etudiant', () => {
    putFile('dm-prof.pdf', 'jean', { kind: 'dm-attachment', dmPeerId: -1 })
    expect(can('prof', 'dm-prof.pdf')).toBe(true)
    expect(can('ta', 'dm-prof.pdf')).toBe(true)
    expect(can('marie', 'dm-prof.pdf')).toBe(false)
    expect(can('profB', 'dm-prof.pdf')).toBe(false)
  })

  it('DM : l etudiant 3 n est pas l enseignant -3', () => {
    putFile('dm-profb.pdf', 'jean', { kind: 'dm-attachment', dmPeerId: -3 })
    expect(can('profB', 'dm-profb.pdf')).toBe(true)
    expect(can('marie', 'dm-profb.pdf')).toBe(false)
  })

  it('PDF signe : l etudiant de la demande, pas un camarade', () => {
    putFile('signed_abc.pdf', 'prof', { kind: 'signature', dmPeerId: 1 })
    expect(can('jean', 'signed_abc.pdf')).toBe(true)
    expect(can('marie', 'signed_abc.pdf')).toBe(false)
    expect(can('profB', 'signed_abc.pdf')).toBe(false)
  })

  it('photo de profil : tout connecte ; admin : tout', () => {
    putFile('photo.png', 'jean', { kind: 'photo-profile' })
    putFile('secret.pdf', 'jean', { kind: 'attachment' })
    expect(can('alice', 'photo.png')).toBe(true)
    expect(can('admin', 'secret.pdf')).toBe(true)
    expect(can('prof', 'secret.pdf')).toBe(false)
  })
})
