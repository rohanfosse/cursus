import { test, expect } from '@playwright/test'
import { TEACHER, STUDENT, loginAndWaitDashboard, navigateTo, provisionStudent } from './helpers'

test.describe('Devoirs', () => {

  test('enseignant voit la page devoirs avec son titre', async ({ page }) => {
    await loginAndWaitDashboard(page, TEACHER.email, TEACHER.password)
    await navigateTo(page, 'devoirs')

    // Le header "Devoirs" confirme que la vue est montee
    await expect(page.locator('.dh-title-text')).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.dh-title-text')).toHaveText('Devoirs')

    // La zone de contenu et le bouton de creation sont presents (role teacher)
    await expect(page.locator('.devoirs-content')).toBeVisible()
    await expect(page.locator('.dh-new')).toBeVisible()
  })

  test('etudiant voit sa vue devoirs apres chargement', async ({ page }) => {
    await provisionStudent()
    await loginAndWaitDashboard(page, STUDENT.email, STUDENT.password)
    await navigateTo(page, 'devoirs')

    // Attendre la fin du chargement : les squelettes disparaissent
    await page.waitForFunction(
      () => !document.querySelector('.devoirs-list .skel-card'),
      { timeout: 15_000 },
    )

    // La vue etudiant affiche soit la grille projets, soit l'etat vide
    // (la cle est l'absence du bouton "+ Nouveau devoir" reserve au prof)
    await expect(page.locator('.dh-new')).not.toBeVisible()
    const hasStudentContent = await page
      .locator('.sdv-summary-row, .dv-page, .empty-state, .devoirs-list')
      .first()
      .isVisible({ timeout: 10_000 })
      .catch(() => false)
    expect(hasStudentContent, 'La vue etudiant doit afficher un contenu ou un etat vide').toBe(true)
  })

})
