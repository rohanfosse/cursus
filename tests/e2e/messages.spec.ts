import { test, expect } from '@playwright/test'
import { TEACHER, loginAndWaitDashboard, navigateTo } from './helpers'

test.describe('Messages', () => {

  test('enseignant : naviguer vers /messages affiche la section avec au moins un canal', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'messages')
    await expect(page).toHaveURL(/messages/, { timeout: 10_000 })
    await page.waitForTimeout(1_500)
    // La sidebar / liste de canaux doit afficher au moins un item cliquable
    const channelList = page.locator(
      '[data-testid="channel-list"], [data-testid="channel-item"], aside a, aside li, aside button, .channel-list, .channel-item',
    )
    await expect(channelList.first()).toBeVisible({ timeout: 10_000 })
  })

  test('enseignant : selectionner un canal affiche la zone de saisie', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'messages')
    await page.waitForTimeout(2_000)

    // Cliquer sur le premier canal visible dans la sidebar
    const firstChannel = page.locator(
      '[data-testid="channel-item"], aside a[href], aside li[role="listitem"], .channel-item',
    ).first()

    // Si aucun canal n'est trouve avec ces selecteurs, on tente une approche plus large
    const hasChannel = await firstChannel.isVisible({ timeout: 5_000 }).catch(() => false)
    if (!hasChannel) {
      // Fallback : n'importe quel lien ou bouton dans la zone laterale gauche
      const fallback = page.locator('aside a, aside button, nav a, .sidebar a, .sidebar button').first()
      await expect(fallback).toBeVisible({ timeout: 5_000 })
      await fallback.click()
    } else {
      await firstChannel.click()
    }

    // Apres avoir selectionne un canal, la zone de saisie de message doit etre visible
    await expect(
      page.locator(
        'textarea, input[placeholder*="essage" i], [data-testid="message-input"], .message-input, [contenteditable="true"]',
      ),
    ).toBeVisible({ timeout: 10_000 })
  })

})
