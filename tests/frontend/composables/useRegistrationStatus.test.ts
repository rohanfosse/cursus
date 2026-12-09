/**
 * Tests pour useRegistrationStatus — l'écran de connexion ne propose
 * « Créer un compte étudiant » que si le serveur accepte les inscriptions.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useRegistrationStatus } from '@/composables/useRegistrationStatus'

const getRegistrationStatus = vi.fn()

beforeEach(() => {
  getRegistrationStatus.mockReset()
  ;(window as unknown as { api: Record<string, unknown> }).api = { getRegistrationStatus }
})

describe('useRegistrationStatus', () => {
  it('est fermé tant que le serveur n\'a pas répondu', () => {
    const { registrationOpen } = useRegistrationStatus()
    expect(registrationOpen.value).toBe(false)
  })

  it('s\'ouvre quand le serveur accepte les inscriptions', async () => {
    getRegistrationStatus.mockResolvedValue({ ok: true, data: { registrationOpen: true } })
    const { registrationOpen, load } = useRegistrationStatus()
    await load()
    expect(registrationOpen.value).toBe(true)
  })

  it('reste fermé quand le serveur les refuse (production pendant la bêta)', async () => {
    getRegistrationStatus.mockResolvedValue({ ok: true, data: { registrationOpen: false } })
    const { registrationOpen, load } = useRegistrationStatus()
    await load()
    expect(registrationOpen.value).toBe(false)
  })

  it('reste fermé si la route est absente ou si l\'appel échoue', async () => {
    getRegistrationStatus.mockResolvedValue({ ok: false, error: 'Not found' })
    const a = useRegistrationStatus()
    await a.load()
    expect(a.registrationOpen.value).toBe(false)

    getRegistrationStatus.mockRejectedValue(new Error('Failed to fetch'))
    const b = useRegistrationStatus()
    await b.load()
    expect(b.registrationOpen.value).toBe(false)
  })
})
