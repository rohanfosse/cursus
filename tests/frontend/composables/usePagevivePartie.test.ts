/**
 * usePagevivePartie : quiz en cours dans la promo, banniere et adresse de jeu (C5).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePagevivePartie, adresseDeLaPartie, prenomDe } from '@/composables/usePagevivePartie'

type Partie = { code: string; titre: string; depuis: string | null }
let surPartie: ((d: { promoId: number; partie: Partie | null }) => void) | null = null
let surSocket: ((connecte: boolean) => void) | null = null
const getPagevivePartie = vi.fn()
const desabonnements = vi.fn()
;(window as unknown as { api: unknown }).api = {
  getPagevivePartie,
  onPagevivePartie: (cb: typeof surPartie) => { surPartie = cb; return desabonnements },
  onSocketStateChange: (cb: typeof surSocket) => { surSocket = cb; return desabonnements },
}

const RECURSIVITE: Partie = { code: '482913', titre: 'Récursivité', depuis: '2026-12-04T09:02:00.000Z' }
const flush = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  usePagevivePartie().arreter()
  getPagevivePartie.mockReset()
  desabonnements.mockReset()
  surPartie = surSocket = null
})

describe('adresse de la partie', () => {
  it('prenom dans l ancre, encode, coupe a 20 caracteres', () => {
    expect(adresseDeLaPartie('https://pagevive.fr/', '482913', 'Léa'))
      .toBe('https://pagevive.fr/jouer/482913?integre=1#pseudo=L%C3%A9a')
    expect(adresseDeLaPartie('https://pagevive.fr', '482913', 'A'.repeat(30)))
      .toBe(`https://pagevive.fr/jouer/482913?integre=1#pseudo=${'A'.repeat(20)}`)
  })

  it('sans prenom : pas d ancre', () => {
    expect(adresseDeLaPartie('https://pagevive.fr', '482913', '')).toBe('https://pagevive.fr/jouer/482913?integre=1')
  })

  it('prenom : le premier mot du nom affiche', () => {
    expect(prenomDe('Jean-Pierre Dupont')).toBe('Jean-Pierre')
    expect(prenomDe('  Alice   Martin ')).toBe('Alice')
    expect(prenomDe(null)).toBe('')
  })
})

describe('usePagevivePartie', () => {
  it('relit la partie au demarrage, avec le site du serveur', async () => {
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: RECURSIVITE, site: 'http://localhost:3100' } })
    const pv = usePagevivePartie()
    pv.demarrer()
    await flush()
    expect(getPagevivePartie).toHaveBeenCalledWith()
    expect(pv.partie.value).toEqual(RECURSIVITE)
    expect(pv.site.value).toBe('http://localhost:3100')
    expect(pv.aAnnoncer.value).toBe(true)
  })

  it('suit les evenements de la promo : debut puis fin', async () => {
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: null, site: 'https://pagevive.fr' } })
    const pv = usePagevivePartie()
    pv.demarrer()
    await flush()
    surPartie!({ promoId: 1, partie: RECURSIVITE })
    expect(pv.aAnnoncer.value).toBe(true)
    surPartie!({ promoId: 1, partie: null })
    expect(pv.partie.value).toBeNull()
    expect(pv.aAnnoncer.value).toBe(false)
  })

  it('a la reconnexion du socket, relit (un evenement a pu se perdre)', async () => {
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: null, site: 'https://pagevive.fr' } })
    const pv = usePagevivePartie()
    pv.demarrer()
    await flush()
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: RECURSIVITE, site: 'https://pagevive.fr' } })
    surSocket!(true)
    await flush()
    expect(getPagevivePartie).toHaveBeenCalledTimes(2)
    expect(pv.partie.value).toEqual(RECURSIVITE)
  })

  it('Plus tard : la banniere se ferme pour cette partie, pas pour la suivante', async () => {
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: RECURSIVITE, site: 'https://pagevive.fr' } })
    const pv = usePagevivePartie()
    pv.demarrer()
    await flush()
    pv.ignorer()
    expect(pv.aAnnoncer.value).toBe(false)
    expect(pv.partie.value).toEqual(RECURSIVITE)
    surPartie!({ promoId: 1, partie: { ...RECURSIVITE, code: '999999', titre: 'Graphes' } })
    expect(pv.aAnnoncer.value).toBe(true)
  })

  it('un seul abonnement ; arreter desabonne et oublie la partie', async () => {
    getPagevivePartie.mockResolvedValue({ ok: true, data: { partie: RECURSIVITE, site: 'https://pagevive.fr' } })
    const pv = usePagevivePartie()
    pv.demarrer()
    pv.demarrer()
    await flush()
    expect(getPagevivePartie).toHaveBeenCalledTimes(1)
    pv.arreter()
    expect(desabonnements).toHaveBeenCalledTimes(2)
    expect(pv.partie.value).toBeNull()
  })

  it('serveur injoignable : rien ne casse, pas de banniere', async () => {
    getPagevivePartie.mockRejectedValue(new Error('hors ligne'))
    const pv = usePagevivePartie()
    pv.demarrer()
    await flush()
    expect(pv.partie.value).toBeNull()
    expect(pv.aAnnoncer.value).toBe(false)
  })
})
