/**
 * Regression test for "no such table: users".
 * Cause : des requetes (bookings, ex-cahiers) faisaient un JOIN sur `users`,
 * qui n'a jamais existe en table.
 * Fix v70 : VIEW `users` unifiant teachers + students.
 */
const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

beforeAll(() => {
  setupTestDb()
})
afterAll(() => teardownTestDb())

describe('users view (v70)', () => {
  it('VIEW users existe et union teachers + students', () => {
    const db = getTestDb()
    const row = db.prepare("SELECT type FROM sqlite_master WHERE name = 'users'").get()
    expect(row).toBeDefined()
    expect(row.type).toBe('view')

    // Le teacher 1 et le student 1 seedes dans setup doivent etre visibles
    const rows = db.prepare('SELECT id, name, role FROM users ORDER BY role, id').all()
    expect(rows.length).toBeGreaterThanOrEqual(2)
    expect(rows.some(r => r.role === 'teacher')).toBe(true)
    expect(rows.some(r => r.role === 'student')).toBe(true)
  })

  it('la table cahiers est supprimee (v95)', () => {
    const db = getTestDb()
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'cahiers'").get()
    expect(row).toBeUndefined()
  })
})
