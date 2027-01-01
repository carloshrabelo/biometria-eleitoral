import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** Opens the Dedos page and waits for the comparisons to load. */
async function open(page: Page) {
  await page.goto('/dedos')
  await expect(page.locator('[data-part="loading"]')).toHaveCount(0, { timeout: 30000 })
}

test('shows the fingers that match and filters by failure kind', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('heading', { name: 'Dedos', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ocorrências por digital', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Total de digitais', level: 2 })).toBeVisible()
  const table = page.getByRole('table', { name: 'Inscrições que bateram em cada dedo, por tipo de falha' })
  await expect(table.locator('tbody tr')).toHaveCount(10)
  await expect(table.getByRole('rowheader', { name: 'Polegar (mão esquerda)' })).toBeVisible()

  const count = page.locator('[data-part="count"]')
  const before = await count.textContent()
  // Only the signs of fraud: the system copy column falls to zero.
  await page.getByRole('combobox', { name: 'Falhas' }).click()
  await page.getByRole('option', { name: 'Indício de fraude' }).click()
  await page.keyboard.press('Escape')
  await expect(count).not.toHaveText(before ?? '')
  const firstRow = table.locator('tbody tr').first()
  await expect(firstRow.locator('td').nth(0)).toHaveText('0')
  await expect(firstRow.locator('td').nth(1)).toHaveText('0')

  // The filters come back on the next visit.
  await open(page)
  await expect(table.locator('tbody tr').first().locator('td').nth(0)).toHaveText('0')
})

for (const mode of ['light', 'dark'] as const) {
  test(`no axe violations (${mode})`, async ({ page }) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
    await open(page)
    await expect(page.locator('[data-part="totals"]')).toBeVisible()
    await page.mouse.move(0, 0)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })
}

test.describe('in English', () => {
  test.use({ locale: 'en-US' })

  test('shows the page in English', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('heading', { name: 'Fingers', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Occurrences by fingerprint', level: 2 })).toBeVisible()
    await expect(page.getByRole('rowheader', { name: 'Left thumb' })).toBeVisible()
  })
})
