/**
 * Modules retires au profit de Page vive (le contenu pedagogique y vit) :
 *   v95 : cahiers collaboratifs
 *   v96 : Lumen (tables lumen_* + promotions.github_org)
 *   v97 : Live v1/v2 (tables live_*) et REX (tables rex_*, mortes)
 */
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

const LUMEN_TABLES = [
  'lumen_github_auth', 'lumen_repos', 'lumen_file_cache', 'lumen_chapter_notes',
  'lumen_chapter_reads', 'lumen_chapter_travaux', 'lumen_chapter_fts',
]

const LIVE_TABLES = [
  'live_sessions', 'live_activities', 'live_responses', 'live_scores',
  'live_sessions_v2', 'live_activities_v2', 'live_responses_v2', 'live_board_cards',
  'live_board_votes', 'live_confusion_signals', 'rex_sessions', 'rex_activities', 'rex_responses',
]

function tableExists(db, name) {
  return !!db.prepare("SELECT 1 FROM sqlite_master WHERE name = ? AND type IN ('table', 'view')").get(name)
}

function promoColumns(db) {
  return db.prepare('PRAGMA table_info(promotions)').all().map(c => c.name)
}

let CURRENT
beforeAll(() => {
  setupTestDb()
  CURRENT = getTestDb().pragma('user_version', { simple: true })
})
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

  it('ne contient plus aucune table live_* ni rex_* (v97)', () => {
    const db = getTestDb()
    const left = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND (name GLOB 'live_*' OR name GLOB 'rex_*')").all()
    expect(left).toEqual([])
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

    expect(db.pragma('user_version', { simple: true })).toBe(CURRENT)
    for (const t of LUMEN_TABLES) expect(tableExists(db, t)).toBe(false)
    expect(promoColumns(db)).not.toContain('github_org')
    // La promo elle-meme est intacte.
    expect(db.prepare('SELECT name FROM promotions WHERE id = 1').get().name).toBe('Promo Test')
  })
})

describe('migration v97 sur une base v96 peuplee', () => {
  it('supprime les tables Live et REX, cles etrangeres actives, sans toucher au reste', () => {
    const db = getTestDb()
    // Reconstitue l'etat v96 : sessions, activites et reponses liees (v1, v2, REX),
    // y compris live_scores qui pointait vers les tables v1.
    db.exec(`
      CREATE TABLE live_sessions (id INTEGER PRIMARY KEY, promo_id INTEGER REFERENCES promotions(id), title TEXT);
      CREATE TABLE live_activities (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE);
      CREATE TABLE live_responses (id INTEGER PRIMARY KEY, activity_id INTEGER NOT NULL REFERENCES live_activities(id) ON DELETE CASCADE, student_id INTEGER);
      CREATE TABLE live_scores (
        id INTEGER PRIMARY KEY,
        session_id INTEGER NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
        activity_id INTEGER NOT NULL REFERENCES live_activities(id) ON DELETE CASCADE
      );
      CREATE TABLE live_sessions_v2 (id INTEGER PRIMARY KEY, promo_id INTEGER REFERENCES promotions(id));
      CREATE TABLE live_activities_v2 (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES live_sessions_v2(id) ON DELETE CASCADE);
      CREATE TABLE live_responses_v2 (id INTEGER PRIMARY KEY, activity_id INTEGER NOT NULL REFERENCES live_activities_v2(id) ON DELETE CASCADE);
      CREATE TABLE live_board_cards (id INTEGER PRIMARY KEY, activity_id INTEGER NOT NULL REFERENCES live_activities_v2(id) ON DELETE CASCADE);
      CREATE TABLE live_board_votes (card_id INTEGER NOT NULL REFERENCES live_board_cards(id) ON DELETE CASCADE, student_id INTEGER);
      CREATE TABLE live_confusion_signals (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES live_sessions_v2(id) ON DELETE CASCADE);
      CREATE TABLE rex_sessions (id INTEGER PRIMARY KEY);
      CREATE TABLE rex_activities (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES rex_sessions(id) ON DELETE CASCADE);
      CREATE TABLE rex_responses (id INTEGER PRIMARY KEY, activity_id INTEGER NOT NULL REFERENCES rex_activities(id) ON DELETE CASCADE);
      INSERT INTO live_sessions VALUES (1, 1, 'Quiz');
      INSERT INTO live_activities VALUES (1, 1);
      INSERT INTO live_responses VALUES (1, 1, 1);
      INSERT INTO live_scores VALUES (1, 1, 1);
      INSERT INTO live_sessions_v2 VALUES (1, 1);
      INSERT INTO live_activities_v2 VALUES (1, 1);
      INSERT INTO live_responses_v2 VALUES (1, 1);
      INSERT INTO live_board_cards VALUES (1, 1);
      INSERT INTO live_board_votes VALUES (1, 1);
      INSERT INTO live_confusion_signals VALUES (1, 1);
      INSERT INTO rex_sessions VALUES (1);
      INSERT INTO rex_activities VALUES (1, 1);
      INSERT INTO rex_responses VALUES (1, 1);
    `)
    db.pragma('user_version = 96')

    const { runMigrations } = require('../../../server/db/schema')
    runMigrations(db)

    expect(db.pragma('user_version', { simple: true })).toBe(CURRENT)
    for (const t of LIVE_TABLES) expect(tableExists(db, t)).toBe(false)
    expect(db.prepare('SELECT name FROM promotions WHERE id = 1').get().name).toBe('Promo Test')
    expect(db.pragma('foreign_key_check')).toEqual([])
  })
})
