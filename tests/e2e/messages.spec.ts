import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, SEL } from './helpers'

test.describe('Messages', () => {

  test('la sidebar affiche les canaux apres connexion', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await page.goto('/#/messages')
    await expect(page).toHaveURL(/messages/, { timeout: 10_000 })

    // La sidebar des canaux est visible
    await expect(page.locator('#sidebar')).toBeVisible({ timeout: 15_000 })

    // Au moins un canal est liste
    await expect(page.locator('.sidebar-item').first()).toBeVisible({ timeout: 10_000 })
  })

  test('cliquer sur un canal ouvre la conversation', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await page.goto('/#/messages')
    await expect(page.locator('#sidebar')).toBeVisible({ timeout: 15_000 })

    // Cliquer sur le premier canal disponible
    await page.locator('.sidebar-item').first().click()

    // L'entete du canal apparait avec son nom
    await expect(page.locator('#channel-header')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('#channel-name')).toBeVisible({ timeout: 10_000 })
    const channelName = await page.locator('#channel-name').textContent()
    expect(channelName?.trim().length).toBeGreaterThan(0)
  })

})
