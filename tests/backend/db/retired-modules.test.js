/**
 * Modules retires au profit de Page vive (le contenu pedagogique y vit) :
 *   v95 : cahiers collaboratifs
 *   v96 : Lumen (tables lumen_* + promotions.github_org)
 */
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

const LUMEN_TABLES = [
  'lumen_github_auth', 'lumen_repos', 'lumen_file_cache', 'lumen_chapter_notes',
  'lumen_chapter_reads', 'lumen_chapter_travaux', 'lumen_chapter_fts',
]

function tableExists(db, name) {
  return !!db.prepare("SELECT 1 FROM sqlite_master WHERE name = ? AND type IN ('table', 'view')").get(name)
}

function promoColumns(db) {
  return db.prepare('PRAGMA table_info(promotions)').all().map(c => c.name)
}

beforeAll(() => setupTestDb())
afterAll(() => teardownTestDb())

describe('schema neuf', () => {
  it('ne contient plus la table cahiers (v95)', () => {
    expect(tableExists(getTestDb(), 'cahiers')).toBe(false)
  })

  it('ne contient plus aucune table lumen_* ni promotions.github_org (v96)', () => {
    const db = getTestDb()
    for (const t of LUMEN_TABLES) expect(tableExists(db, t)).toBe(false)
    expect(promoColumns(db)).not.toContain('github_org')
  })
})

describe('migration v96 sur une base v95 peuplee', () => {
  it('supprime les tables Lumen et leurs donnees, cles etrangeres actives', () => {
    const db = getTestDb()
    // Reconstitue l'etat v95 : tables Lumen avec donnees liees entre elles.
    db.exec(`
      ALTER TABLE promotions ADD COLUMN github_org TEXT;
      UPDATE promotions SET github_org = 'cesi-demo' WHERE id = 1;
      CREATE TABLE lumen_github_auth (user_type TEXT, user_id INTEGER, access_token TEXT);
      CREATE TABLE lumen_repos (
        id INTEGER PRIMARY KEY, promo_id INTEGER NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
        owner TEXT, repo TEXT
      );
      CREATE TABLE lumen_file_cache (repo_id INTEGER NOT NULL REFERENCES lumen_repos(id) ON DELETE CASCADE, path TEXT);
      CREATE TABLE lumen_chapter_notes (student_id INTEGER, repo_id INTEGER NOT NULL REFERENCES lumen_repos(id) ON DELETE CASCADE, path TEXT);
      CREATE TABLE lumen_chapter_reads (student_id INTEGER, repo_id INTEGER NOT NULL REFERENCES lumen_repos(id) ON DELETE CASCADE, path TEXT);
      CREATE TABLE lumen_chapter_travaux (
        travail_id INTEGER, repo_id INTEGER NOT NULL REFERENCES lumen_repos(id) ON DELETE CASCADE, chapter_path TEXT
      );
      CREATE VIRTUAL TABLE lumen_chapter_fts USING fts5(repo_id UNINDEXED, chapter_path UNINDEXED, title, content);
      INSERT INTO lumen_github_auth VALUES ('teacher', 1, 'enc');
      INSERT INTO lumen_repos VALUES (1, 1, 'cesi-demo', 'algo');
      INSERT INTO lumen_file_cache VALUES (1, 'ch1.md');
      INSERT INTO lumen_chapter_notes VALUES (1, 1, 'ch1.md');
      INSERT INTO lumen_chapter_reads VALUES (1, 1, 'ch1.md');
      INSERT INTO lumen_chapter_travaux VALUES (1, 1, 'ch1.md');
      INSERT INTO lumen_chapter_fts VALUES (1, 'ch1.md', 'Tri', 'contenu');
    `)
    db.pragma('user_version = 95')

    // Require tardif : schema.js capture getDb au chargement, il doit voir
    // la connexion de test posee par setupTestDb.
    const { runMigrations } = require('../../../server/db/schema')
    runMigrations(db)

    expect(db.pragma('user_version', { simple: true })).toBe(96)
    for (const t of LUMEN_TABLES) expect(tableExists(db, t)).toBe(false)
    expect(promoColumns(db)).not.toContain('github_org')
    // La promo elle-meme est intacte.
    expect(db.prepare('SELECT name FROM promotions WHERE id = 1').get().name).toBe('Promo Test')
  })
})
