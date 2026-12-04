/**
 * Portee d'une piece jointe d'apres la conversation ouverte : le canal, ou
 * l'autre participant du message direct.
 */
import { describe, it, expect } from 'vitest'
import { messageUploadScope } from '@/utils/uploadScope'

function state(over: Partial<Parameters<typeof messageUploadScope>[0]>) {
  return { activeChannelId: null, activeDmStudentId: null, activeDmPeerId: null, currentUser: { id: 3 }, ...over }
}

describe('messageUploadScope', () => {
  it('channel: the open channel', () => {
    expect(messageUploadScope(state({ activeChannelId: 12 }))).toEqual({ kind: 'message-attachment', channelId: 12 })
  })

  it('student writing to a teacher: the teacher', () => {
    expect(messageUploadScope(state({ activeDmStudentId: 3, activeDmPeerId: -1 })))
      .toEqual({ kind: 'dm-attachment', dmPeerId: -1 })
  })

  it('teacher writing in a student box: the student', () => {
    expect(messageUploadScope(state({ currentUser: { id: -1 }, activeDmStudentId: 3, activeDmPeerId: null })))
      .toEqual({ kind: 'dm-attachment', dmPeerId: 3 })
    expect(messageUploadScope(state({ currentUser: { id: -1 }, activeDmStudentId: 3, activeDmPeerId: -1 })))
      .toEqual({ kind: 'dm-attachment', dmPeerId: 3 })
  })

  it('between students, from either side: the other student', () => {
    expect(messageUploadScope(state({ currentUser: { id: 3 }, activeDmStudentId: 3, activeDmPeerId: 7 })))
      .toEqual({ kind: 'dm-attachment', dmPeerId: 7 })
    expect(messageUploadScope(state({ currentUser: { id: 7 }, activeDmStudentId: 3, activeDmPeerId: 7 })))
      .toEqual({ kind: 'dm-attachment', dmPeerId: 3 })
  })

  it('no other participant, or nothing open: no scope (author only)', () => {
    expect(messageUploadScope(state({ activeDmStudentId: 3, activeDmPeerId: null }))).toBeUndefined()
    expect(messageUploadScope(state({}))).toBeUndefined()
  })
})
