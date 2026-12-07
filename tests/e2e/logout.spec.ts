import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, SEL } from './helpers'

test.describe('Deconnexion', () => {

  test('un utilisateur connecte peut se deconnecter et retourne au login', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)

    // Ouvrir le modal parametres via le bouton avatar du NavRail
    await page.click('#nav-user-avatar')

    // Le modal parametres doit s'ouvrir
    await expect(page.locator('.stg-nav-danger')).toBeVisible({ timeout: 10_000 })

    // Cliquer sur "Se deconnecter"
    await page.click('.stg-nav-danger')

    // Apres deconnexion on revient sur le formulaire de login
    await expect(page.locator(SEL.emailInput)).toBeVisible({ timeout: 15_000 })

    // La session est effacee du localStorage
    const sessionCleared = await page.evaluate(
      () => !localStorage.getItem('cc_session'),
    )
    expect(sessionCleared).toBe(true)
  })

})
