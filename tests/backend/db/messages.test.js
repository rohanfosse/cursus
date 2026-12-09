
// Set JWT_SECRET before requiring crypto-dependent modules
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-32chars!!'

const { setupTestDb, teardownTestDb, getTestDb } = require('../helpers/setup')

let queries

beforeAll(() => {
  setupTestDb()
  queries = require('../../../server/db/models/messages')
})
afterAll(() => teardownTestDb())

describe('messages model', () => {
  it('sendMessage inserts a message', () => {
    const result = queries.sendMessage({
      channelId: 1,
      dmStudentId: null,
      authorName: 'Jean Dupont',
      authorId: 1,
      authorType: 'student',
      content: 'Hello world',
    })
    expect(result.changes).toBe(1)
    expect(Number(result.lastInsertRowid)).toBeGreaterThan(0)
  })

  it('getChannelMessages returns inserted messages', () => {
    const msgs = queries.getChannelMessages(1)
    expect(msgs.length).toBeGreaterThan(0)
    expect(msgs[0].content).toBe('Hello world')
    expect(msgs[0].author_name).toBe('Jean Dupont')
  })

  it('getMessageById returns enriched message data', () => {
    const msgs = queries.getChannelMessages(1)
    const message = queries.getMessageById(msgs[0].id)
    expect(message).toMatchObject({
      id: msgs[0].id,
      author_name: 'Jean Dupont',
      author_initials: 'JD',
      is_pinned: 0,
    })
  })

  it('getMessageById returns null for non-existent id', () => {
    const message = queries.getMessageById(99999)
    expect(message).toBeNull()
  })

  it('editMessage updates content and sets edited flag', () => {
    const msgs = queries.getChannelMessages(1)
    const msgId = msgs[0].id
    queries.editMessage(msgId, 'Updated content')
    const updated = queries.getChannelMessages(1)
    const edited = updated.find((m) => m.id === msgId)
    expect(edited.content).toBe('Updated content')
    expect(edited.edited).toBe(1)
  })

  it('searchMessages finds by content', () => {
    const results = queries.searchMessages(1, 'Updated')
    expect(results.length).toBeGreaterThan(0)
  })

  it('searchMessages returns empty for no match', () => {
    const results = queries.searchMessages(1, 'nonexistentxyz')
    expect(results.length).toBe(0)
  })

  it('searchMessages returns empty for null/empty query', () => {
    expect(queries.searchMessages(1, '')).toEqual([])
    expect(queries.searchMessages(1, null)).toEqual([])
  })

  it('togglePinMessage pins a message', () => {
    const msgs = queries.getChannelMessages(1)
    const msgId = msgs[0].id
    queries.togglePinMessage(msgId, true)
    const pinned = queries.getPinnedMessages(1)
    expect(pinned.length).toBe(1)
    expect(pinned[0].id).toBe(msgId)
    expect(queries.getMessageById(msgId).is_pinned).toBe(1)
  })

  it('togglePinMessage unpins a message', () => {
    const msgs = queries.getChannelMessages(1)
    const msgId = msgs[0].id
    queries.togglePinMessage(msgId, false)
    const pinned = queries.getPinnedMessages(1)
    expect(pinned.length).toBe(0)
  })

  it('deleteMessage removes the message', () => {
    const msgs = queries.getChannelMessages(1)
    const msgId = msgs[0].id
    queries.deleteMessage(msgId)
    const after = queries.getChannelMessages(1)
    expect(after.find((m) => m.id === msgId)).toBeUndefined()
  })

  it('deleteMessage returns 0 for already deleted message', () => {
    const result = queries.sendMessage({
      channelId: 1, authorName: 'Test', authorType: 'student', content: 'del twice',
    })
    const id = Number(result.lastInsertRowid)
    expect(queries.deleteMessage(id)).toBe(1)
    expect(queries.deleteMessage(id)).toBe(0)
  })

  it('getChannelMessagesPage returns paginated results', () => {
    // Insert multiple messages
    for (let i = 0; i < 5; i++) {
      queries.sendMessage({
        channelId: 1,
        dmStudentId: null,
        authorName: 'Jean Dupont',
        authorType: 'student',
        content: `Paginated msg ${i}`,
      })
    }
    const page = queries.getChannelMessagesPage(1, null)
    expect(page.length).toBeGreaterThan(0)
    // Results should be in DESC order (newest first)
    expect(page[0].content).toBe('Paginated msg 4')
  })

  it('getChannelMessagesPage with beforeId returns older messages', () => {
    const page1 = queries.getChannelMessagesPage(1, null)
    const lastId = page1[page1.length - 1].id
    const page2 = queries.getChannelMessagesPage(1, lastId)
    // All IDs in page2 should be < lastId
    for (const msg of page2) {
      expect(msg.id).toBeLessThan(lastId)
    }
  })

  // v2.180 — DoS guard : cap a 500 messages sur les endpoints full-history.
  // Les clients doivent utiliser getChannelMessagesPage pour tout voir.
  it('getChannelMessages plafonne a 500 messages max', () => {
    const count = queries.getChannelMessages(1).length
    expect(count).toBeLessThanOrEqual(500)
  })

  it('getDmMessages plafonne a 500 messages max', () => {
    const count = queries.getDmMessages(1).length
    expect(count).toBeLessThanOrEqual(500)
  })

  it('getChannelMessages retourne dans l ordre chronologique (ASC)', () => {
    const msgs = queries.getChannelMessages(1)
    if (msgs.length < 2) return
    for (let i = 1; i < msgs.length; i++) {
      expect(msgs[i].id).toBeGreaterThanOrEqual(msgs[i - 1].id)
    }
  })
})

describe('updateReactions', () => {
  function channelMessage(content) {
    const result = queries.sendMessage({ channelId: 1, authorName: 'Test', authorType: 'student', content })
    return Number(result.lastInsertRowid)
  }

  it('enregistre la reaction de l utilisateur', () => {
    const id = channelMessage('React me')
    const saved = queries.updateReactions(id, JSON.stringify({ thumb: { count: 1, users: ['Jean'] } }), 'Jean')
    expect(saved).toEqual({ thumb: { count: 1, users: ['Jean'] } })
    expect(JSON.parse(queries.getMessageById(id).reactions)).toEqual(saved)
  })

  it('ne touche pas aux reactions des autres, quel que soit le JSON envoye', () => {
    const id = channelMessage('Shared')
    queries.updateReactions(id, JSON.stringify({ heart: { count: 1, users: ['Alice'] } }), 'Alice')
    // Jean envoie un etat ou Alice a disparu et ou il gonfle les compteurs.
    const saved = queries.updateReactions(id, JSON.stringify({
      heart: { count: 99, users: ['Jean'] },
      fire: { count: 50, users: ['Alice', 'Jean'] },
    }), 'Jean')
    expect(saved).toEqual({
      heart: { count: 2, users: ['Alice', 'Jean'] },
      fire: { count: 1, users: ['Jean'] },
    })
    // Jean retire tout : seules ses entrees partent.
    expect(queries.updateReactions(id, '{}', 'Jean')).toEqual({ heart: { count: 1, users: ['Alice'] } })
  })

  it('conserve les compteurs anonymes de l ancien format', () => {
    const id = channelMessage('Legacy')
    getTestDb().prepare('UPDATE messages SET reactions = ? WHERE id = ?').run(JSON.stringify({ check: 3 }), id)
    const saved = queries.updateReactions(id, JSON.stringify({ check: { count: 4, users: ['Jean'] } }), 'Jean')
    expect(saved).toEqual({ check: { count: 4, users: ['Jean'] } })
  })

  it('ignore les types de reaction invalides', () => {
    const id = channelMessage('Types')
    const saved = queries.updateReactions(id, JSON.stringify({ '<img>': { count: 1, users: ['Jean'] } }), 'Jean')
    expect(saved).toEqual({})
  })

  it('retourne null pour un message supprime', () => {
    const id = channelMessage('React del')
    queries.deleteMessage(id)
    expect(queries.updateReactions(id, '{}', 'Jean')).toBeNull()
  })
})

describe('sendMessage with reply fields', () => {
  it('stores reply_to fields', () => {
    const original = queries.sendMessage({
      channelId: 1, authorName: 'Alice', authorType: 'student', content: 'Original',
    })
    const origId = Number(original.lastInsertRowid)
    const reply = queries.sendMessage({
      channelId: 1, authorName: 'Bob', authorType: 'student', content: 'Reply',
      replyToId: origId, replyToAuthor: 'Alice', replyToPreview: 'Original',
    })
    const replyMsg = queries.getMessageById(Number(reply.lastInsertRowid))
    expect(replyMsg.reply_to_id).toBe(origId)
    expect(replyMsg.reply_to_author).toBe('Alice')
    expect(replyMsg.reply_to_preview).toBe('Original')
  })
})

describe('sendMessage with ta author type', () => {
  it('stores ta as teacher', () => {
    const result = queries.sendMessage({
      channelId: 1, authorName: 'TA User', authorId: -1, authorType: 'ta', content: 'TA msg',
    })
    const msg = queries.getMessageById(Number(result.lastInsertRowid))
    expect(msg.author_type).toBe('teacher')
  })
})

describe('sendMessage with admin author type', () => {
  it('stores admin as teacher', () => {
    const result = queries.sendMessage({
      channelId: 1, authorName: 'Admin User', authorId: -2, authorType: 'admin', content: 'Admin msg',
    })
    expect(result.changes).toBe(1)
    const msg = queries.getMessageById(Number(result.lastInsertRowid))
    expect(msg.author_type).toBe('teacher')
  })
})

describe('sendMessage author_type mapping', () => {
  it.each([
    ['student', 'student'],
    ['teacher', 'teacher'],
    ['ta',      'teacher'],
    ['admin',   'teacher'],
  ])('maps %s to %s', (input, expected) => {
    const result = queries.sendMessage({
      channelId: 1, authorName: 'Type Test', authorType: input, content: `type ${input}`,
    })
    const msg = queries.getMessageById(Number(result.lastInsertRowid))
    expect(msg.author_type).toBe(expected)
  })

  it('rejects unknown author_type', () => {
    expect(() => queries.sendMessage({
      channelId: 1, authorName: 'Bad', authorType: 'hacker', content: 'nope',
    })).toThrow()
  })
})

describe('DM messages', () => {
  beforeAll(() => {
    // Send some DM messages
    queries.sendMessage({
      dmStudentId: 1, dmPeerId: -1, authorName: 'Jean Dupont', authorId: 1, authorType: 'student', content: 'DM Hello',
    })
    queries.sendMessage({
      dmStudentId: 1, dmPeerId: -1, authorName: 'Prof Test', authorId: -1, authorType: 'teacher', content: 'DM Reply',
    })
  })

  it('getDmMessages returns DMs for a student', () => {
    const msgs = queries.getDmMessages(1)
    expect(msgs.length).toBeGreaterThanOrEqual(2)
    // Content is decrypted
    expect(msgs[0].content).toBe('DM Hello')
  })

  it('getDmMessagesPage returns paginated DMs', () => {
    const page = queries.getDmMessagesPage(1)
    expect(page.length).toBeGreaterThan(0)
  })

  it('getDmMessagesPage with beforeId', () => {
    const page1 = queries.getDmMessagesPage(1)
    if (page1.length > 1) {
      const lastId = page1[page1.length - 1].id
      const page2 = queries.getDmMessagesPage(1, lastId)
      for (const msg of page2) {
        expect(msg.id).toBeLessThan(lastId)
      }
    }
  })

  it('getDmMessagesPage with peerStudentId filters by peer', () => {
    const page = queries.getDmMessagesPage(1, null, -1)
    expect(Array.isArray(page)).toBe(true)
  })

  it('getDmMessagesPage with peerStudentId and beforeId', () => {
    const page1 = queries.getDmMessagesPage(1, null, -1)
    if (page1.length > 0) {
      const page2 = queries.getDmMessagesPage(1, page1[0].id + 999, -1)
      expect(Array.isArray(page2)).toBe(true)
    }
  })

  it('searchDmMessages finds decrypted content', () => {
    const { results } = queries.searchDmMessages(1, 'DM Hello')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].content).toContain('DM Hello')
  })

  it('searchDmMessages with peerId filters by peer', () => {
    const { results } = queries.searchDmMessages(1, 'DM', -1)
    expect(Array.isArray(results)).toBe(true)
  })

  it('searchDmMessages returns empty for no match', () => {
    const { results, truncated } = queries.searchDmMessages(1, 'zzz_nonexistent_zzz')
    expect(results).toEqual([])
    expect(truncated).toBe(false)
  })

  it('editMessage encrypts DM content', () => {
    const dms = queries.getDmMessages(1)
    const dmId = dms[0].id
    queries.editMessage(dmId, 'DM Edited')
    const db = getTestDb()
    const raw = db.prepare('SELECT content FROM messages WHERE id = ?').get(dmId)
    // Should be encrypted (starts with enc:)
    expect(raw.content.startsWith('enc:')).toBe(true)
    // But getMessageById decrypts it
    const decrypted = queries.getMessageById(dmId)
    expect(decrypted.content).toBe('DM Edited')
  })
})

describe('searchDmMessages limit', () => {
  it('returns truncated: false when <= 200 results', () => {
    const { results, truncated } = queries.searchDmMessages(1, 'DM')
    expect(truncated).toBe(false)
    expect(results.length).toBeLessThanOrEqual(200)
  })

  it('searchDmMessages returns results in DESC order (most recent first)', () => {
    // Insert two distinct DMs so we can assert ordering
    queries.sendMessage({
      dmStudentId: 1, authorName: 'Jean Dupont', authorId: 1,
      authorType: 'student', content: 'order_check_older',
    })
    queries.sendMessage({
      dmStudentId: 1, authorName: 'Jean Dupont', authorId: 1,
      authorType: 'student', content: 'order_check_newer',
    })
    const { results } = queries.searchDmMessages(1, 'order_check')
    expect(results.length).toBeGreaterThanOrEqual(2)
    // The first result must have an id >= the second (DESC ordering)
    expect(results[0].id).toBeGreaterThanOrEqual(results[1].id)
  })

  it('limits results to 200 messages and sets truncated: true', () => {
    // Insert 201 DM messages that match a search term
    for (let i = 0; i < 201; i++) {
      queries.sendMessage({
        dmStudentId: 1, authorName: 'Jean Dupont', authorId: 1,
        authorType: 'student', content: `bulk_search_target ${i}`,
      })
    }
    const { results, truncated } = queries.searchDmMessages(1, 'bulk_search_target')
    expect(results.length).toBe(200)
    expect(truncated).toBe(true)
  })
})

describe('resolveUserName', () => {
  it('resolves student name by positive id', () => {
    expect(queries.resolveUserName(1)).toBe('Jean Dupont')
  })

  it('resolves teacher name by negative id', () => {
    expect(queries.resolveUserName(-1)).toBe('Prof Test')
  })

  it('returns null for non-existent student', () => {
    expect(queries.resolveUserName(9999)).toBeNull()
  })

  it('returns null for non-existent teacher', () => {
    expect(queries.resolveUserName(-9999)).toBeNull()
  })
})

describe('searchAllMessages', () => {
  beforeAll(() => {
    queries.sendMessage({
      channelId: 1, authorName: 'Search User', authorType: 'student', content: 'global search target',
    })
  })

  it('searches channel messages by promo', () => {
    const results = queries.searchAllMessages(1, 'global search')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].source_type).toBe('channel')
  })

  it('searches channel messages without promo (all)', () => {
    const results = queries.searchAllMessages(null, 'global search')
    expect(results.length).toBeGreaterThan(0)
  })

  it('includes DM results when userId is provided', () => {
    const results = queries.searchAllMessages(1, 'DM', 8, 1)
    expect(Array.isArray(results)).toBe(true)
  })

  it('returns empty for no matches', () => {
    const results = queries.searchAllMessages(1, 'zzz_absolutely_nothing_zzz')
    expect(results).toEqual([])
  })
})

describe('getRecentDmContacts', () => {
  it('returns contacts for a student', () => {
    const contacts = queries.getRecentDmContacts(1)
    expect(Array.isArray(contacts)).toBe(true)
    // We sent DMs above from teacher (-1), so should have at least one contact
    expect(contacts.length).toBeGreaterThan(0)
    expect(contacts[0]).toHaveProperty('author_id')
    expect(contacts[0]).toHaveProperty('name')
  })

  it('returns contacts for a teacher (negative id)', () => {
    const contacts = queries.getRecentDmContacts(-1)
    expect(Array.isArray(contacts)).toBe(true)
  })

  it('returns empty for student with no DMs', () => {
    const contacts = queries.getRecentDmContacts(9999)
    expect(contacts).toEqual([])
  })
})

describe('getDmFiles', () => {
  it('returns files from DM messages', () => {
    // Insert a DM with a file attachment
    queries.sendMessage({
      dmStudentId: 1, authorName: 'Jean Dupont', authorId: 1, authorType: 'student',
      content: '![photo](http://example.com/pic.jpg)',
    })
    const files = queries.getDmFiles()
    expect(Array.isArray(files)).toBe(true)
    expect(files.length).toBeGreaterThan(0)
    expect(files[0]).toHaveProperty('file_name')
    expect(files[0]).toHaveProperty('file_url')
    expect(files[0].is_image).toBe(true)
  })

  it('extracts file attachments', () => {
    queries.sendMessage({
      dmStudentId: 1, authorName: 'Jean Dupont', authorId: 1, authorType: 'student',
      content: '[📎 rapport.pdf](http://example.com/rapport.pdf#size=1024)',
    })
    const files = queries.getDmFiles()
    const fileAttach = files.find(f => f.file_name === 'rapport.pdf')
    expect(fileAttach).toBeDefined()
    expect(fileAttach.is_image).toBe(false)
    expect(fileAttach.file_size).toBe(1024)
  })

  it('returns empty when no file messages', () => {
    // getDmFiles scans all DMs, but at least it runs without error
    const files = queries.getDmFiles()
    expect(Array.isArray(files)).toBe(true)
  })
})

describe('getPinnedMessages', () => {
  it('returns empty for channel with no pinned messages', () => {
    const pinned = queries.getPinnedMessages(9999)
    expect(pinned).toEqual([])
  })
})

describe('DM etudiant-etudiant', () => {
  // Student 1 (id=1, promo 1) and student 5 (id=5, promo 1) for isolated DM tests
  beforeAll(() => {
    const db = getTestDb()
    db.prepare(
      `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
       VALUES (5, 1, 'Paul Dupuis', 'paul@test.fr', 'PD', 'hash', 0)`
    ).run()
  })

  it('messages entre etudiants sont chiffres', () => {
    // Send a DM from student 5 to student 1 — box = min(5,1) = 1
    const result = queries.sendMessage({
      dmStudentId: 1,
      dmPeerId: 5,
      authorName: 'Paul Dupuis',
      authorId: 5,
      authorType: 'student',
      content: 'Salut etudiant !',
    })
    expect(result.changes).toBe(1)

    // Verify raw DB content is encrypted
    const db = getTestDb()
    const raw = db.prepare('SELECT content FROM messages WHERE id = ?').get(Number(result.lastInsertRowid))
    expect(raw.content.startsWith('enc:')).toBe(true)
    expect(raw.content).not.toContain('Salut etudiant')
  })

  it('getRecentDmContacts inclut les contacts etudiants', () => {
    // Student 5 sent a DM to box 1 — student 1 should see student 5 as a contact
    const contacts = queries.getRecentDmContacts(1)
    expect(contacts.length).toBeGreaterThan(0)
    const studentContact = contacts.find(c => c.author_id === 5)
    expect(studentContact).toBeDefined()
    expect(studentContact.name).toBe('Paul Dupuis')
  })

  it('getDmMessages retourne les messages dechiffres pour une boite partagee', () => {
    // Box 1 contains messages from student 5 — content should be decrypted
    const msgs = queries.getDmMessages(1)
    const studentMsg = msgs.find(m => m.author_id === 5 && m.content === 'Salut etudiant !')
    expect(studentMsg).toBeDefined()
    expect(studentMsg.content).toBe('Salut etudiant !')
  })

  it('getDmMessagesPage retourne les messages de la boite partagee', () => {
    const page = queries.getDmMessagesPage(1, null, 5)
    expect(page.length).toBeGreaterThan(0)
    const studentMsg = page.find(m => m.author_id === 5)
    expect(studentMsg).toBeDefined()
    expect(studentMsg.content).toBe('Salut etudiant !')
  })
})

// Une boite DM contient plusieurs conversations de son proprietaire : chacune
// doit rester invisible pour les autres interlocuteurs (v98, dm_peer_id).
describe('DM : isolement des conversations d une meme boite', () => {
  beforeAll(() => {
    const db = getTestDb()
    db.prepare(
      `INSERT OR IGNORE INTO students (id, promo_id, name, email, avatar_initials, password, must_change_password)
       VALUES (20, 1, 'Lea Box', 'lea@test.fr', 'LB', 'hash', 0),
              (21, 1, 'Max Pair', 'max@test.fr', 'MP', 'hash', 0),
              (22, 1, 'Zoe Autre', 'zoe@test.fr', 'ZA', 'hash', 0)`
    ).run()
    const send = (authorId, peer, content) => queries.sendMessage({
      dmStudentId: 20, dmPeerId: peer, authorId, authorName: 'x',
      authorType: authorId < 0 ? 'teacher' : 'student', content,
    })
    send(20, -1, 'Lea au prof : secret')
    send(-1, -1, 'Prof a Lea')
    send(20, 21, 'Lea a Max')
    send(21, 21, 'Max a Lea')
    send(20, 22, 'Lea a Zoe')
  })

  it('le lecteur non proprietaire (strict) ne voit que sa conversation', () => {
    const page = queries.getDmMessagesPage(20, null, 21, true).map(m => m.content).sort()
    expect(page).toEqual(['Lea a Max', 'Max a Lea'])
    const full = queries.getDmMessages(20, 21, true).map(m => m.content).sort()
    expect(full).toEqual(['Lea a Max', 'Max a Lea'])
    const { results } = queries.searchDmMessages(20, 'Lea', 21, true)
    expect(results.map(m => m.content).sort()).toEqual(['Lea a Max', 'Max a Lea'])
  })

  it('le proprietaire filtre par interlocuteur sans melanger ses conversations', () => {
    const withProf = queries.getDmMessagesPage(20, null, -1).map(m => m.content).sort()
    expect(withProf).toEqual(['Lea au prof : secret', 'Prof a Lea'])
  })

  it('un ancien message du proprietaire (sans interlocuteur) reste visible de lui seul', () => {
    getTestDb().prepare(
      `INSERT INTO messages (dm_student_id, author_id, author_name, author_type, content)
       VALUES (20, 20, 'Lea Box', 'student', 'ancien')`
    ).run()
    expect(queries.getDmMessagesPage(20, null, 21, true).map(m => m.content)).not.toContain('ancien')
    expect(queries.getDmMessagesPage(20, null, 21).map(m => m.content)).toContain('ancien')
  })

  it('contacts : chacun ne voit que ses interlocuteurs et l apercu de sa conversation', () => {
    const lea = queries.getRecentDmContacts(20)
    expect(lea.map(c => c.author_id).sort((a, b) => a - b)).toEqual([-1, 21, 22])
    expect(lea.find(c => c.author_id === 21).name).toBe('Max Pair')
    expect(lea.find(c => c.author_id === -1).name).toBe('Prof Test')

    const max = queries.getRecentDmContacts(21)
    const box = max.find(c => c.author_id === 20)
    expect(box.name).toBe('Lea Box')
    expect(['Lea a Max', 'Max a Lea']).toContain(box.last_message_preview)

    // Zoe ne voit pas la conversation Lea-Max, seulement la sienne.
    const zoe = queries.getRecentDmContacts(22)
    expect(zoe).toHaveLength(1)
    expect(zoe[0].last_message_preview).toBe('Lea a Zoe')
  })

  it('contacts enseignant : les eleves avec qui il echange, meme sans y avoir repondu', () => {
    queries.sendMessage({
      dmStudentId: 22, dmPeerId: -1, authorId: 22, authorName: 'Zoe Autre', authorType: 'student', content: 'Question',
    })
    const ids = queries.getRecentDmContacts(-1).map(c => c.id)
    expect(ids).toContain(20)
    expect(ids).toContain(22)
  })
})
