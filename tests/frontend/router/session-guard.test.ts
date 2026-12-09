/**
 * Sans session, le router ne telecharge pas la vue demandee (l'ecran de
 * connexion la remplace) et la reprend apres la connexion.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const vueVide = { default: { render: () => null } }
vi.mock('@/views/DashboardView.vue', () => vueVide)
vi.mock('@/views/MessagesView.vue', () => vueVide)
vi.mock('@/views/DevoirsView.vue', () => vueVide)
vi.mock('@/views/DocumentsView.vue', () => vueVide)
vi.mock('@/views/DemoLandingView.vue', () => vueVide)

const SESSION = 'cc_session'

async function routerNeuf() {
  vi.resetModules()
  return import('@/router')
}

describe('router : vues chargees seulement avec une session', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
  })

  it('sans session, la navigation est suspendue (aucune vue resolue)', async () => {
    const { default: router } = await routerNeuf()
    await router.push('/messages')
    expect(router.currentRoute.value.matched).toHaveLength(0)
  })

  it('une route publique reste accessible sans session', async () => {
    const { default: router } = await routerNeuf()
    await router.push('/demo')
    expect(router.currentRoute.value.name).toBe('demo')
  })

  it('apres connexion, la route demandee est reprise', async () => {
    const { default: router, resumeAfterLogin } = await routerNeuf()
    await router.push('/devoirs')
    localStorage.setItem(SESSION, JSON.stringify({ id: 1, type: 'student' }))
    resumeAfterLogin()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/devoirs'))
  })

  it("la racine redirige vers le tableau de bord, charge apres connexion seulement", async () => {
    const { default: router, resumeAfterLogin } = await routerNeuf()
    await router.push('/')
    expect(router.currentRoute.value.matched).toHaveLength(0)
    localStorage.setItem(SESSION, JSON.stringify({ id: 1, type: 'student' }))
    resumeAfterLogin()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/dashboard'))
  })

  it('avec une session, la navigation est normale', async () => {
    localStorage.setItem(SESSION, JSON.stringify({ id: 1, type: 'student' }))
    const { default: router } = await routerNeuf()
    await router.push('/messages')
    expect(router.currentRoute.value.path).toBe('/messages')
  })

  it("reconnexion sur une vue deja affichee : resumeAfterLogin ne change rien", async () => {
    localStorage.setItem(SESSION, JSON.stringify({ id: 1, type: 'student' }))
    const { default: router, resumeAfterLogin } = await routerNeuf()
    await router.push('/messages')
    resumeAfterLogin()
    await new Promise(r => setTimeout(r, 20))
    expect(router.currentRoute.value.path).toBe('/messages')
  })
})
