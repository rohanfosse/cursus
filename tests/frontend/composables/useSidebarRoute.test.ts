import { describe, it, expect } from 'vitest'
import { routeHasSidebar, SIDEBAR_ROUTES } from '@/composables/useSidebarRoute'

describe('routeHasSidebar', () => {
  it('garde la barre latérale là où elle porte une liste', () => {
    expect(routeHasSidebar('messages')).toBe(true)
    expect(routeHasSidebar('documents')).toBe(true)
    expect(routeHasSidebar('fichiers')).toBe(true)
  })

  it('la retire sur les pages sans liste', () => {
    for (const name of ['dashboard', 'devoirs', 'agenda', 'booking', 'jeux', 'signets', 'admin']) {
      expect(routeHasSidebar(name)).toBe(false)
    }
  })

  it('ignore une route sans nom', () => {
    expect(routeHasSidebar(undefined)).toBe(false)
    expect(routeHasSidebar(null)).toBe(false)
    expect(routeHasSidebar(Symbol('x'))).toBe(false)
  })

  it('ne liste que trois pages', () => {
    expect([...SIDEBAR_ROUTES].sort()).toEqual(['documents', 'fichiers', 'messages'])
  })
})
