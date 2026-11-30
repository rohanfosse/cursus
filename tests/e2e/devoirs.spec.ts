import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, navigateTo } from './helpers'

test.describe('Devoirs', () => {

  test('l\'enseignant accède à la section devoirs et voit l\'en-tête', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'devoirs')
    // Le composant DevoirsHeader rend un ui-page-header avec data-section="devoirs"
    await expect(page.locator('.ui-page-header[data-section="devoirs"]')).toBeVisible({ timeout: 15_000 })
  })

  test('la vue devoirs enseignant affiche des projets ou un état vide (pas de crash)', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'devoirs')
    // Soit TeacherProjectHome (.dv-page) ou EmptyState sont rendus — jamais un écran blanc
    const content = page.locator('.dv-page, .empty-state, .dh-loading')
    await expect(content.first()).toBeVisible({ timeout: 20_000 })
  })

  test('la section devoirs est protégée : un accès direct sans session redirige vers le login', async ({ page }) => {
    // Accès direct sans être connecté
    await page.goto('/#/devoirs')
    // Le guard redirige vers / (login) quand cc_session est absent
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible({ timeout: 15_000 })
  })

})
