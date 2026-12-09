/**
 * v99 : uploads.promo_id, et portee deduite pour les fichiers deja envoyes
 * (l'application n'en declarait aucune) d'apres ce qui les reference.
 */
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

let CURRENT
beforeAll(() => {
  setupTestDb()
  CURRENT = getTestDb().pragma('user_version', { simple: true })
})
afterAll(() => teardownTestDb())

function scopes(db) {
  return Object.fromEntries(
    db.prepare('SELECT filename, owner_id, owner_type, kind, channel_id, dm_peer_id, travail_id, promo_id FROM uploads').all()
      .map(({ filename, ...rest }) => [filename, rest])
  )
}

it('le schema neuf porte uploads.promo_id', () => {
  const cols = getTestDb().prepare('PRAGMA table_info(uploads)').all().map(c => c.name)
  expect(cols).toContain('promo_id')
})

it('migre une base v98 : portee reprise des references, DM et fichiers deja scopes laisses tels quels', () => {
  const db = getTestDb()
  db.exec(`
    ALTER TABLE uploads DROP COLUMN promo_id;
    INSERT INTO travaux (id, promo_id, channel_id, title, deadline, type, published)
      VALUES (1, 1, 1, 'TP', '2030-01-01', 'livrable', 1);

    INSERT INTO uploads (filename, owner_id, owner_type, kind) VALUES
      ('100_a_rendu.pdf',    1, 'student', 'attachment'),
      ('100_b_ressource.pdf',1, 'teacher', 'attachment'),
      ('100_c_doc.pdf',      1, 'teacher', 'attachment'),
      ('100_d_asigner.pdf',  1, 'student', 'attachment'),
      ('100_e_canal.png',    1, 'student', 'attachment'),
      ('100_f_dm.png',       1, 'student', 'attachment'),
      ('100_g_orphelin.pdf', 1, 'student', 'attachment');
    INSERT INTO uploads (filename, owner_id, owner_type, kind, channel_id) VALUES
      ('100_h_deja.png', 1, 'student', 'message-attachment', 2);

    INSERT INTO depots (travail_id, student_id, file_name, file_path)
      VALUES (1, 1, 'rendu.pdf', 'https://cursus.example/uploads/100_a_rendu.pdf');
    INSERT INTO ressources (travail_id, type, name, path_or_url)
      VALUES (1, 'file', 'Sujet', '/uploads/100_b_ressource.pdf');
    INSERT INTO channel_documents (promo_id, channel_id, type, name, path_or_url)
      VALUES (1, 1, 'file', 'Support', '/uploads/100_c_doc.pdf');
    INSERT INTO signature_requests (message_id, dm_student_id, file_url, file_name, status, signed_file_url, signer_id)
      VALUES (1, 1, '/uploads/100_d_asigner.pdf', 'convention.pdf', 'signed', '/uploads/signed_0123abcd.pdf', -1);
    INSERT INTO messages (id, channel_id, author_id, author_name, author_type, content)
      VALUES (950, 1, 1, 'Jean Dupont', 'student', 'Voici ![schema](/uploads/100_e_canal.png#size=10)'),
             (951, 1, 1, 'Jean Dupont', 'student', 'Ancien /uploads/100_h_deja.png');
    INSERT INTO messages (id, dm_student_id, author_id, author_name, author_type, content)
      VALUES (952, 1, 1, 'Jean Dupont', 'student', 'enc:/uploads/100_f_dm.png');
  `)
  db.pragma('user_version = 98')

  // Require tardif : schema.js doit voir la connexion de test.
  const { runMigrations } = require('../../../server/db/schema')
  runMigrations(db)

  expect(db.pragma('user_version', { simple: true })).toBe(CURRENT)
  const s = scopes(db)
  expect(s['100_a_rendu.pdf']).toMatchObject({ kind: 'depot', travail_id: 1, channel_id: null })
  expect(s['100_b_ressource.pdf']).toMatchObject({ kind: 'document', travail_id: 1 })
  expect(s['100_c_doc.pdf']).toMatchObject({ kind: 'document', channel_id: 1, promo_id: 1 })
  expect(s['100_d_asigner.pdf']).toMatchObject({ kind: 'signature', dm_peer_id: 1 })
  expect(s['100_e_canal.png']).toMatchObject({ kind: 'message-attachment', channel_id: 1 })
  // Contenu chiffre : pas de reprise, le fichier reste a son auteur.
  expect(s['100_f_dm.png']).toMatchObject({ kind: 'attachment', channel_id: null, dm_peer_id: null })
  expect(s['100_g_orphelin.pdf']).toMatchObject({ kind: 'attachment', channel_id: null, travail_id: null, promo_id: null })
  // Deja scope : inchange, meme s'il est cite dans un autre canal.
  expect(s['100_h_deja.png']).toMatchObject({ kind: 'message-attachment', channel_id: 2 })
  // PDF signe ecrit par le serveur : enregistre, portee du DM de l'etudiant.
  expect(s['signed_0123abcd.pdf']).toEqual({
    owner_id: 1, owner_type: 'teacher', kind: 'signature',
    channel_id: null, dm_peer_id: 1, travail_id: null, promo_id: null,
  })
})
