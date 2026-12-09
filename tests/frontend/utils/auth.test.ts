import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/constants', () => ({
  STORAGE_KEYS: { SESSION: 'cc_session' },
}))

import { getAuthToken, authUrl } from '@/utils/auth'

const store: Record<string, string> = {}
const localStorageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { store[key] = value }),
  removeItem: vi.fn((key: string) => { delete store[key] }),
  clear: vi.fn(() => { for (const k of Object.keys(store)) delete store[k] }),
  length: 0,
  key: vi.fn(() => null),
}
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true })

beforeEach(() => {
  localStorageMock.clear()
  vi.clearAllMocks()
})

describe('getAuthToken', () => {
  it('returns token from stored session', () => {
    store['cc_session'] = JSON.stringify({ token: 'jwt123' })
    expect(getAuthToken()).toBe('jwt123')
  })

  it('returns empty string when no session', () => {
    expect(getAuthToken()).toBe('')
  })

  it('returns empty string when session has no token', () => {
    store['cc_session'] = JSON.stringify({ name: 'Jean' })
    expect(getAuthToken()).toBe('')
  })

  it('handles corrupt JSON gracefully', () => {
    store['cc_session'] = '{bad json!!!'
    expect(getAuthToken()).toBe('')
  })
})

describe('authUrl', () => {
  // Le pont (preload ou shim) signe les adresses : authUrl ne fabrique rien
  // lui-meme et ne met jamais le jeton de session dans une adresse.
  const signFileUrl = vi.fn((url: string) => `${url}?ft=signed`)
  const getFileToken = vi.fn().mockResolvedValue({ ok: true, data: { token: 't', expiresAt: Date.now() + 3600_000 } })

  beforeEach(() => {
    signFileUrl.mockClear()
    getFileToken.mockClear()
    ;(window as unknown as { api: unknown }).api = { signFileUrl, getFileToken }
  })

  it('returns empty string for null/undefined input', () => {
    expect(authUrl(null)).toBe('')
    expect(authUrl(undefined)).toBe('')
  })

  it('returns the address signed by the bridge', () => {
    expect(authUrl('http://localhost:3000/uploads/file.pdf')).toBe('http://localhost:3000/uploads/file.pdf?ft=signed')
    expect(signFileUrl).toHaveBeenCalledWith('http://localhost:3000/uploads/file.pdf')
  })

  it('never puts the session token in the address', () => {
    store['cc_session'] = JSON.stringify({ token: 'session-jwt' })
    signFileUrl.mockImplementationOnce((url: string) => url)
    const result = authUrl('http://localhost:3000/uploads/file.pdf')
    expect(result).toBe('http://localhost:3000/uploads/file.pdf')
    expect(result).not.toContain('session-jwt')
  })

  it('asks for a file token when an upload address comes back unsigned', () => {
    signFileUrl.mockImplementationOnce((url: string) => url)
    authUrl('http://localhost:3000/uploads/file.pdf')
    expect(getFileToken).toHaveBeenCalledTimes(1)
  })

  it('leaves the address untouched without a bridge', () => {
    ;(window as unknown as { api: unknown }).api = undefined
    expect(authUrl('http://localhost:3000/uploads/file.pdf')).toBe('http://localhost:3000/uploads/file.pdf')
  })
})
