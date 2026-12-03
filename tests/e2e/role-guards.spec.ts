import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard } from './helpers'

/** Demarre une session demo etudiant et attend le dashboard */
async function startDemoStudent(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/#/demo')
  await page.waitForSelector('button:has-text("Etudiant")', { timeout: 20_000 })
  await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes('/api/demo/start') && r.request().method() === 'POST',
      { timeout: 20_000 },
    ),
    page.click('button:has-text("Etudiant")'),
  ])
  await expect(page).toHaveURL(/dashboard/, { timeout: 20_000 })
  await page.waitForSelector('#app-shell, .app-shell, .app-columns', { state: 'attached', timeout: 20_000 })
  await page.waitForTimeout(500)
}

test.describe('Gardes de route (controle des roles)', () => {

  test('demo etudiant : /admin (role admin requis) redirige vers /dashboard', async ({ page }) => {
    await startDemoStudent(page)
    // Tentative d'acces direct a la route admin
    await page.goto('/#/admin')
    // Le guard beforeEach detecte le role insuffisant et redirige vers /dashboard
    await expect(page).toHaveURL(/dashboard/, { timeout: 5_000 })
    // Verifier que la vue admin n'est pas rendue
    await expect(page.locator('[data-testid="admin-view"], .admin-view, .admin-panel')).not.toBeVisible()
  })

  test('demo etudiant : /fichiers (role teacher requis) redirige vers /dashboard', async ({ page }) => {
    await startDemoStudent(page)
    await page.goto('/#/fichiers')
    await expect(page).toHaveURL(/dashboard/, { timeout: 5_000 })
  })

  test('enseignant : /admin (role admin requis) redirige vers /dashboard', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    // Un enseignant (niveau 2) ne peut pas acceder a la route admin (niveau 3)
    await page.goto('/#/admin')
    await expect(page).toHaveURL(/dashboard/, { timeout: 5_000 })
  })

})
