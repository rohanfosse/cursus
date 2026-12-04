/**
 * v98 : messages.dm_peer_id (interlocuteur d'un message direct), reprise des
 * messages existants d'apres leur auteur.
 */
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

let CURRENT
beforeAll(() => {
  setupTestDb()
  CURRENT = getTestDb().pragma('user_version', { simple: true })
})
afterAll(() => teardownTestDb())

function messageColumns(db) {
  return db.prepare('PRAGMA table_info(messages)').all().map(c => c.name)
}

it('le schema neuf porte dm_peer_id et son index', () => {
  const db = getTestDb()
  expect(messageColumns(db)).toContain('dm_peer_id')
  expect(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_messages_dm_peer'").get()).toBeTruthy()
})

it('migre une base v97 : interlocuteur repris de l auteur, messages du proprietaire laisses sans', () => {
  const db = getTestDb()
  db.exec(`
    INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
      VALUES (7, 1, 'Max Pair', 'max@test.fr', 'MP', 'hash', 0);
    DROP INDEX idx_messages_dm_peer;
    ALTER TABLE messages DROP COLUMN dm_peer_id;
  `)
  expect(messageColumns(db)).not.toContain('dm_peer_id')
  const insert = db.prepare(
    `INSERT INTO messages (id, channel_id, dm_student_id, author_id, author_name, author_type, content)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  insert.run(901, null, 1, 1, 'Jean Dupont', 'student', 'enc:proprietaire')
  insert.run(902, null, 1, -1, 'Prof Test', 'teacher', 'enc:prof')
  insert.run(903, null, 1, 7, 'Max Pair', 'student', 'enc:camarade')
  insert.run(904, 1, null, 1, 'Jean Dupont', 'student', 'canal')
  db.pragma('user_version = 97')

  // Require tardif : schema.js doit voir la connexion de test.
  const { runMigrations } = require('../../../server/db/schema')
  runMigrations(db)

  expect(db.pragma('user_version', { simple: true })).toBe(CURRENT)
  const peers = Object.fromEntries(
    db.prepare('SELECT id, dm_peer_id FROM messages WHERE id BETWEEN 901 AND 904').all().map(r => [r.id, r.dm_peer_id])
  )
  expect(peers).toEqual({ 901: null, 902: -1, 903: 7, 904: null })
  expect(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_messages_dm_peer'").get()).toBeTruthy()
})
