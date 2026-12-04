/**
 * usePageviveCle : cle de liaison Page vive de l'enseignant (C3).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const showToast = vi.fn()
vi.mock('@/composables/useToast', () => ({ useToast: () => ({ showToast }) }))

const api = {
  getPageviveCle: vi.fn(),
  setPageviveCle: vi.fn(),
  deletePageviveCle: vi.fn(),
}
;(window as unknown as { api: typeof api }).api = api

const INFO = { debut: 'pv_aaaaa', creeeLe: '2026-12-04 10:00:00' }

// Etat partage au niveau du module : un module neuf par test.
async function charger() {
  vi.resetModules()
  const { usePageviveCle } = await import('@/composables/usePageviveCle')
  return usePageviveCle()
}

beforeEach(() => {
  showToast.mockClear()
  for (const fn of Object.values(api)) fn.mockReset()
})

describe('usePageviveCle', () => {
  it('refresh lit la cle enregistree', async () => {
    api.getPageviveCle.mockResolvedValue({ ok: true, data: { cle: INFO } })
    const pv = await charger()
    expect(pv.chargee.value).toBe(false)
    await pv.refresh()
    expect(pv.cle.value).toEqual(INFO)
    expect(pv.chargee.value).toBe(true)
  })

  it('refresh hors ligne laisse l etat tel quel', async () => {
    api.getPageviveCle.mockRejectedValue(new Error('offline'))
    const pv = await charger()
    await pv.refresh()
    expect(pv.cle.value).toBeNull()
    expect(pv.chargee.value).toBe(false)
  })

  it('enregistrer : cle retenue, version incrementee, saisie nettoyee', async () => {
    api.setPageviveCle.mockResolvedValue({ ok: true, data: { cle: INFO, liaisonsRetirees: 0 } })
    const pv = await charger()
    expect(await pv.enregistrer('  pv_abc  ')).toBe(true)
    expect(api.setPageviveCle).toHaveBeenCalledWith('pv_abc')
    expect(pv.cle.value).toEqual(INFO)
    expect(pv.version.value).toBe(1)
    expect(pv.enCours.value).toBe(false)
    expect(showToast).toHaveBeenCalledWith('Clé Page vive enregistrée.', 'success')
  })

  it('enregistrer : signale les promos deliees par une cle d un autre compte', async () => {
    api.setPageviveCle.mockResolvedValue({ ok: true, data: { cle: INFO, liaisonsRetirees: 2 } })
    const pv = await charger()
    await pv.enregistrer('pv_abc')
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('2 promos déliées'), 'info')
  })

  it('enregistrer : cle refusee, message du serveur, rien ne change', async () => {
    api.setPageviveCle.mockResolvedValue({ ok: false, error: 'Page vive refuse cette clé.' })
    const pv = await charger()
    expect(await pv.enregistrer('pv_mauvaise')).toBe(false)
    expect(pv.cle.value).toBeNull()
    expect(pv.version.value).toBe(0)
    expect(showToast).toHaveBeenCalledWith('Page vive refuse cette clé.', 'error')
  })

  it('retirer : plus de cle, version incrementee, liaisons deliees annoncees', async () => {
    api.getPageviveCle.mockResolvedValue({ ok: true, data: { cle: INFO } })
    api.deletePageviveCle.mockResolvedValue({ ok: true, data: { liaisonsRetirees: 1 } })
    const pv = await charger()
    await pv.refresh()
    await pv.retirer()
    expect(pv.cle.value).toBeNull()
    expect(pv.version.value).toBe(1)
    expect(showToast).toHaveBeenCalledWith('Clé retirée, 1 promo déliée.', 'success')
  })

  it('l etat est partage entre les appels du composable', async () => {
    api.setPageviveCle.mockResolvedValue({ ok: true, data: { cle: INFO, liaisonsRetirees: 0 } })
    vi.resetModules()
    const { usePageviveCle } = await import('@/composables/usePageviveCle')
    const a = usePageviveCle()
    const b = usePageviveCle()
    await a.enregistrer('pv_abc')
    expect(b.cle.value).toEqual(INFO)
  })
})
