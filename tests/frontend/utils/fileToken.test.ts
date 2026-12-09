/**
 * Jeton de fichier (src/preload/fileToken.ts), partage par le preload et le
 * shim web : seules les adresses /uploads du serveur Cursus recoivent ?ft=.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  withParam,
  makeIsServerUpload,
  createFileTokenCache,
  appendUploadScope,
  FILE_TOKEN_MARGIN_MS,
} from '../../../src/preload/fileToken'

const SERVER = 'https://cursus.example'
const isServerUpload = makeIsServerUpload([SERVER, ''])

function tokenResponse(expiresInMs = 3600_000, token = 'ft-1') {
  return { ok: true, data: { token, expiresAt: Date.now() + expiresInMs } }
}

afterEach(() => { vi.useRealTimers() })

describe('withParam', () => {
  it('adds the parameter', () => {
    expect(withParam('/uploads/a.pdf', 'ft', 'x')).toBe('/uploads/a.pdf?ft=x')
  })

  it('keeps other parameters and the anchor', () => {
    expect(withParam('/uploads/a.png?v=1#size=20', 'ft', 'x')).toBe('/uploads/a.png?v=1&ft=x#size=20')
  })

  it('replaces an older ft and drops a legacy session token', () => {
    expect(withParam('/uploads/a.pdf?token=jwt&ft=old&v=2', 'ft', 'new')).toBe('/uploads/a.pdf?v=2&ft=new')
  })

  it('encodes the value', () => {
    expect(withParam('/uploads/a.pdf', 'ft', 'a+b/c')).toBe('/uploads/a.pdf?ft=a%2Bb%2Fc')
  })
})

describe('makeIsServerUpload', () => {
  it('accepts relative and server uploads only', () => {
    expect(isServerUpload('/uploads/a.pdf')).toBe(true)
    expect(isServerUpload(`${SERVER}/uploads/a.pdf`)).toBe(true)
    expect(isServerUpload(`${SERVER}/api/files/token`)).toBe(false)
    expect(isServerUpload('https://evil.example/uploads/a.pdf')).toBe(false)
    expect(isServerUpload('https://cursus.example.evil.test/uploads/a.pdf')).toBe(false)
  })

  it('ignores a trailing slash on the origin', () => {
    expect(makeIsServerUpload([`${SERVER}/`])(`${SERVER}/uploads/a.pdf`)).toBe(true)
  })
})

describe('createFileTokenCache', () => {
  it('signs nothing before a token is known, and asks for one', () => {
    const fetchToken = vi.fn().mockResolvedValue(tokenResponse())
    const cache = createFileTokenCache(fetchToken, isServerUpload)
    expect(cache.sign('/uploads/a.pdf')).toBe('/uploads/a.pdf')
    expect(fetchToken).toHaveBeenCalledTimes(1)
  })

  it('signs server uploads once the token is cached', async () => {
    const cache = createFileTokenCache(vi.fn().mockResolvedValue(tokenResponse()), isServerUpload)
    await cache.get()
    expect(cache.sign(`${SERVER}/uploads/a.pdf`)).toBe(`${SERVER}/uploads/a.pdf?ft=ft-1`)
  })

  it('never sends the token to another site', async () => {
    const cache = createFileTokenCache(vi.fn().mockResolvedValue(tokenResponse()), isServerUpload)
    await cache.get()
    expect(cache.sign('https://evil.example/uploads/a.pdf')).toBe('https://evil.example/uploads/a.pdf')
    expect(cache.sign('https://example.com/cat.png')).toBe('https://example.com/cat.png')
  })

  it('signs an address of its own server built by the caller (link preview images)', async () => {
    const cache = createFileTokenCache(vi.fn().mockResolvedValue(tokenResponse()), isServerUpload)
    const proxy = `${SERVER}/api/link-preview/image?url=${encodeURIComponent('https://pagevive.fr/x.png')}`
    expect(cache.signOwn(proxy)).toBe(proxy)
    await cache.get()
    expect(cache.signOwn(proxy)).toBe(`${proxy}&ft=ft-1`)
  })

  it('shares one request between concurrent callers', async () => {
    const fetchToken = vi.fn().mockResolvedValue(tokenResponse())
    const cache = createFileTokenCache(fetchToken, isServerUpload)
    const [a, b] = await Promise.all([cache.get(), cache.get()])
    expect(a).toEqual(b)
    expect(fetchToken).toHaveBeenCalledTimes(1)
    await cache.get()
    expect(fetchToken).toHaveBeenCalledTimes(1)
  })

  it('forgets the token at logout', async () => {
    const cache = createFileTokenCache(vi.fn().mockResolvedValue(tokenResponse()), isServerUpload)
    await cache.get()
    cache.clear()
    expect(cache.sign('/uploads/a.pdf')).toBe('/uploads/a.pdf')
  })

  it('renews a token close to expiry', async () => {
    const fetchToken = vi.fn()
      .mockResolvedValueOnce(tokenResponse(FILE_TOKEN_MARGIN_MS - 1000, 'old'))
      .mockResolvedValueOnce(tokenResponse(3600_000, 'new'))
    const cache = createFileTokenCache(fetchToken, isServerUpload)
    await cache.get()
    // Encore valide : la signature sert l'ancien jeton et lance le renouvellement.
    expect(cache.sign('/uploads/a.pdf')).toBe('/uploads/a.pdf?ft=old')
    await cache.get()
    expect(cache.sign('/uploads/a.pdf')).toBe('/uploads/a.pdf?ft=new')
    expect(fetchToken).toHaveBeenCalledTimes(2)
  })

  it('does not sign with an expired token', async () => {
    vi.useFakeTimers()
    const cache = createFileTokenCache(
      vi.fn().mockResolvedValueOnce(tokenResponse(1000)).mockResolvedValue({ ok: false }),
      isServerUpload,
    )
    await cache.get()
    vi.advanceTimersByTime(2000)
    expect(cache.sign('/uploads/a.pdf')).toBe('/uploads/a.pdf')
  })

  it('returns null outside a session or on a network error', async () => {
    expect(await createFileTokenCache(vi.fn().mockResolvedValue({ ok: false }), isServerUpload).get()).toBeNull()
    expect(await createFileTokenCache(vi.fn().mockRejectedValue(new Error('offline')), isServerUpload).get()).toBeNull()
  })
})

describe('appendUploadScope', () => {
  it('adds the defined fields only', () => {
    const form = new FormData()
    appendUploadScope(form, { kind: 'depot', travailId: 9, channelId: null, promoId: undefined })
    expect([...form.entries()]).toEqual([['kind', 'depot'], ['travailId', '9']])
  })

  it('adds nothing without a scope', () => {
    const form = new FormData()
    appendUploadScope(form, undefined)
    expect([...form.entries()]).toEqual([])
  })
})
