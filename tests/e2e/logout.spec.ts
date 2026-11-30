import { test, expect } from '@playwright/test'
import { TEACHER, SEL, loginAndWaitDashboard } from './helpers'

test.describe('Déconnexion', () => {

  test('l\'enseignant peut se déconnecter depuis les paramètres', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    // Ouvrir le modal paramètres via le bouton avatar du NavRail
    await page.click('#nav-user-avatar')
    // Le bouton "Se deconnecter" est dans le nav du SettingsModal
    const logoutBtn = page.locator('button.stg-nav-danger, button:has-text("Se deconnecter"), button:has-text("Déconnexion")')
    await expect(logoutBtn.first()).toBeVisible({ timeout: 10_000 })
    await logoutBtn.first().click()
    // Après déconnexion : le formulaire de login doit redevenir visible
    await expect(page.locator(SEL.emailInput)).toBeVisible({ timeout: 15_000 })
  })

  test('après déconnexion, la session est effacée (cc_session absent de localStorage)', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await page.click('#nav-user-avatar')
    const logoutBtn = page.locator('button.stg-nav-danger, button:has-text("Se deconnecter"), button:has-text("Déconnexion")')
    await expect(logoutBtn.first()).toBeVisible({ timeout: 10_000 })
    await logoutBtn.first().click()
    await expect(page.locator(SEL.emailInput)).toBeVisible({ timeout: 15_000 })
    // La clé de session doit avoir été supprimée du localStorage
    const session = await page.evaluate(() => localStorage.getItem('cc_session'))
    expect(session).toBeNull()
  })

})
