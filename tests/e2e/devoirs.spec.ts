import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, navigateTo } from './helpers'

test.describe('Devoirs', () => {

  test('enseignant : naviguer vers /devoirs charge la vue travaux', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'devoirs')
    await expect(page).toHaveURL(/devoirs/, { timeout: 10_000 })
    // Attendre que les chunks lazy soient hydrates
    await page.waitForTimeout(1_500)
    // La zone devoirs-area doit etre presente (conteneur racine de DevoirsView)
    await expect(page.locator('.devoirs-area')).toBeVisible({ timeout: 10_000 })
  })

  test('demo etudiant : naviguer vers /devoirs charge la vue student', async ({ page }) => {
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
    // Attendre l'app-shell avant la navigation
    await page.waitForSelector('#app-shell, .app-shell, .app-columns', { state: 'attached', timeout: 20_000 })
    await page.waitForTimeout(1_000)

    await navigateTo(page, 'devoirs')
    await expect(page).toHaveURL(/devoirs/, { timeout: 10_000 })
    await page.waitForTimeout(1_500)
    // La zone devoirs-area doit etre presente pour l'etudiant aussi
    await expect(page.locator('.devoirs-area')).toBeVisible({ timeout: 10_000 })
  })

})
