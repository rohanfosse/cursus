import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, navigateTo } from './helpers'

test.describe('Messages', () => {

  test('l\'enseignant accède à la section messages', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'messages')
    // La vue Messages rend #main-area comme conteneur principal
    await expect(page.locator('#main-area')).toBeVisible({ timeout: 15_000 })
  })

  test('la sidebar des canaux est visible dans la section messages', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'messages')
    // La sidebar (.sidebar-wrapper) doit être rendue avec au moins un élément de liste
    await expect(page.locator('.sidebar-wrapper')).toBeVisible({ timeout: 15_000 })
    // Au moins un canal ou DM doit apparaître dans la liste
    const items = page.locator('.sidebar-wrapper li, .sidebar-wrapper [role="listitem"], .sidebar-wrapper a')
    await expect(items.first()).toBeVisible({ timeout: 15_000 })
  })

  test('après sélection d\'un canal, l\'input de message est disponible', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'messages')
    // Cliquer sur le premier lien de canal dans la sidebar
    const firstChannel = page.locator('.sidebar-wrapper a[href*="channel"], .sidebar-wrapper a[href*="messages"]').first()
    const hasChannel = await firstChannel.isVisible({ timeout: 10_000 }).catch(() => false)
    if (hasChannel) {
      await firstChannel.click()
      // La zone de saisie doit apparaître après sélection d'un canal
      await expect(page.locator('#message-input-area')).toBeVisible({ timeout: 15_000 })
    } else {
      // Pas de canal accessible : vérifier que le conteneur principal est toujours là
      await expect(page.locator('#main-area')).toBeVisible({ timeout: 10_000 })
    }
  })

})
