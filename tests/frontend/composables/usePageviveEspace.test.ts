/**
 * usePageviveEspace : ouverture de l'espace Page vive de la promo (C4).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePageviveEspace, SITE_PAR_DEFAUT } from '@/composables/usePageviveEspace'

const openPageviveEspace = vi.fn()
;(window as unknown as { api: unknown }).api = { openPageviveEspace }

const PRET = {
  ok: true,
  data: { reliee: true, site: 'https://pagevive.fr', url: 'https://pagevive.fr/espace/cpi-a2/entree?integre=1#passe=x', expireLe: null, espaceTitre: 'CPI A2' },
}

beforeEach(() => { openPageviveEspace.mockReset() })

describe('usePageviveEspace', () => {
  it('etudiant : demande sans promo (le serveur prend la sienne), espace pret', async () => {
    openPageviveEspace.mockResolvedValue(PRET)
    const pv = usePageviveEspace()
    await pv.ouvrir(7, true)
    expect(openPageviveEspace).toHaveBeenCalledWith(null)
    expect(pv.etat.value).toBe('pret')
    expect(pv.adresse.value).toBe(PRET.data.url)
    expect(pv.espaceTitre.value).toBe('CPI A2')
  })

  it('equipe : demande la promo active ; sans promo active, rien n est demande', async () => {
    openPageviveEspace.mockResolvedValue(PRET)
    const pv = usePageviveEspace()
    await pv.ouvrir(3, false)
    expect(openPageviveEspace).toHaveBeenCalledWith(3)
    await pv.ouvrir(null, false)
    expect(openPageviveEspace).toHaveBeenCalledTimes(1)
    expect(pv.etat.value).toBe('sans-promo')
    expect(pv.adresse.value).toBeNull()
  })

  it('promo non reliee : etat dedie, site repris du serveur', async () => {
    openPageviveEspace.mockResolvedValue({ ok: true, data: { reliee: false, site: 'http://localhost:3100' } })
    const pv = usePageviveEspace()
    await pv.ouvrir(null, true)
    expect(pv.etat.value).toBe('non-reliee')
    expect(pv.site.value).toBe('http://localhost:3100')
    expect(pv.adresse.value).toBeNull()
  })

  it('refus ou panne : message du serveur, adresse videe', async () => {
    openPageviveEspace.mockResolvedValueOnce(PRET)
    openPageviveEspace.mockResolvedValueOnce({ ok: false, error: 'Page vive ne répond pas, réessayez dans un moment.' })
    const pv = usePageviveEspace()
    await pv.ouvrir(null, true)
    await pv.ouvrir(null, true)
    expect(pv.etat.value).toBe('erreur')
    expect(pv.erreur.value).toMatch(/ne répond pas/)
    expect(pv.adresse.value).toBeNull()
  })

  it('serveur injoignable : erreur lisible, site par defaut conserve', async () => {
    openPageviveEspace.mockRejectedValue(new Error('offline'))
    const pv = usePageviveEspace()
    await pv.ouvrir(null, true)
    expect(pv.etat.value).toBe('erreur')
    expect(pv.erreur.value).toBe('Impossible de joindre le serveur.')
    expect(pv.site.value).toBe(SITE_PAR_DEFAUT)
  })

  it('changement de promo pendant l attente : seule la derniere reponse compte', async () => {
    let repondreA: (v: unknown) => void = () => {}
    openPageviveEspace
      .mockImplementationOnce(() => new Promise((r) => { repondreA = r }))
      .mockResolvedValueOnce({ ok: true, data: { ...PRET.data, espaceTitre: 'Promo B' } })
    const pv = usePageviveEspace()
    const a = pv.ouvrir(1, false)
    await pv.ouvrir(2, false)
    repondreA({ ok: true, data: { ...PRET.data, espaceTitre: 'Promo A' } })
    await a
    expect(pv.espaceTitre.value).toBe('Promo B')
  })
})
