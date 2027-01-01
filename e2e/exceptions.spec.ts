import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** Waits for the electoral zones: the list or the empty state in place of the loading. */
async function loaded(page: Page) {
  await expect(page.locator('[data-component="ExceptionsPage"] [data-part="list"]')).toBeVisible({ timeout: 30000 })
}

const list = (page: Page) => page.getByRole('table', { name: /Zonas eleitorais em que a parcela a recadastrar/ })

test('Exceções lists the zones past the limit, the worst first, and pages them', async ({ page }) => {
  await page.goto('/qualidade/excecoes')
  await expect(page.getByRole('heading', { name: 'Exceções', level: 2 })).toBeVisible()
  await loaded(page)
  const summary = page.locator('[data-part="summary"]')
  await expect(summary).toContainText('Zonas acima do limite')
  await expect(summary).toContainText('de 3.033')

  // The default: face or fingerprint above 70%, a page of ten, the largest share first.
  await expect(page.getByRole('combobox', { name: 'Limite a recadastrar' })).toContainText('Acima de 70%')
  const rows = list(page).locator('tbody tr')
  await expect(rows).toHaveCount(10)
  const share = async (index: number) =>
    Number((await rows.nth(index).locator('td').nth(8).textContent())!.replace('%', '').replace(',', '.'))
  expect(await share(0)).toBeGreaterThanOrEqual(await share(9))
  expect(await share(9)).toBeGreaterThan(70)
  await expect(page.getByRole('navigation', { name: 'Páginas das exceções' })).toBeVisible()

  // A lower limit lists more zones.
  const count = page.locator('[data-part="list"] p[aria-live]')
  const before = Number((await count.textContent())!.replace(/\D/g, ''))
  await page.getByRole('combobox', { name: 'Limite a recadastrar' }).click()
  await page.getByRole('option', { name: 'Acima de 65%' }).click()
  await expect.poll(async () => Number((await count.textContent())!.replace(/\D/g, ''))).toBeGreaterThan(before)
})

test('Exceções shows an empty state when no zone passes', async ({ page }) => {
  await page.goto('/qualidade/excecoes')
  await loaded(page)
  await page.getByRole('combobox', { name: 'Olhar' }).click()
  await page.getByRole('option', { name: 'Face e digital' }).click()
  await page.getByRole('combobox', { name: 'Limite a recadastrar' }).click()
  await page.getByRole('option', { name: 'Acima de 80%' }).click()
  await expect(page.getByText(/Nenhuma zona passa de 80%/)).toBeVisible()
  await expect(list(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeDisabled()
})

test('Exceções exports the list and opens a zone on the map', async ({ page }) => {
  await page.goto('/qualidade/excecoes')
  await loaded(page)
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar CSV' }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe('excecoes.csv')

  const zone = (await list(page).locator('tbody tr').first().locator('td').nth(1).textContent())!
  await list(page)
    .locator('tbody tr')
    .first()
    .getByRole('link', { name: /Ver no mapa/ })
    .click()
  await expect(page).toHaveURL(/\/mapa$/)
  await expect(page.getByText(zone).first()).toBeVisible()
})

for (const mode of ['light', 'dark'] as const) {
  test(`Exceções has no axe violations (${mode})`, async ({ page }) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
    await page.goto('/qualidade/excecoes')
    await loaded(page)
    await page.mouse.move(0, 0)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
}

test.describe('in English', () => {
  test.use({ locale: 'en-US' })

  test('Exceptions reads in English', async ({ page }) => {
    await page.goto('/qualidade/excecoes')
    await expect(page.getByRole('heading', { name: 'Exceptions', level: 2 })).toBeVisible()
    await loaded(page)
    await expect(page.getByRole('heading', { name: 'Electoral zones above the limit', level: 3 })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Look at' })).toContainText('Face or fingerprint')
    await expect(page.locator('[data-part="summary"]')).toContainText('of 3,033')
  })
})
