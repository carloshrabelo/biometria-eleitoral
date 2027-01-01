import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** Opens the search and waits for the records (the examples show when they are loaded). */
async function openSearch(page: Page, path = '/qualidade/inscricao') {
  await page.goto(path)
  await expect(page.locator('[data-part="loading"]')).toHaveCount(0, { timeout: 30000 })
}

test('searches by name, opens a registration and comes back to the results', async ({ page }) => {
  await openSearch(page)
  await expect(page.getByRole('heading', { name: 'Detalhamento por inscrição', level: 2 })).toBeVisible()
  const examples = page.locator('[data-part="examples"] [data-component="RegistrationItem"]')
  await expect(examples).toHaveCount(5)
  // A name from the examples: its first word finds it.
  const name = (await examples.first().getByRole('link').textContent())!.trim()
  const word = name.split(' ')[0]
  await page.getByRole('searchbox', { name: 'Nome ou título eleitoral' }).fill(word)
  await expect(page).toHaveURL(new RegExp(`\\?q=${encodeURIComponent(word)}`))
  const results = page.locator('[data-part="results"] [data-component="RegistrationItem"]')
  await expect(results.first()).toBeVisible()
  expect(await results.count()).toBeLessThanOrEqual(20)
  await expect(page.locator('[data-part="results"]')).toContainText(/inscriç(ão|ões) encontrada/)

  const first = results.first().getByRole('link')
  const chosen = (await first.textContent())!.trim()
  await first.click()
  await expect(page.getByRole('heading', { name: chosen, level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Qualidade da coleta', level: 3 })).toBeVisible()
  await expect(page.getByRole('table', { name: /médias da zona/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Abrir o caso/ })).toBeVisible()

  await page.getByRole('link', { name: 'Voltar aos resultados' }).click()
  await expect(page.getByRole('searchbox', { name: 'Nome ou título eleitoral' })).toHaveValue(word)
})

test('finds a registration by voter ID digits', async ({ page }) => {
  await openSearch(page)
  await page.getByRole('searchbox', { name: 'Nome ou título eleitoral' }).fill('000.0')
  await expect(page.locator('[data-part="results"]')).toBeVisible()
})

test('shows the similarity for a registration after the first of its case', async ({ page }) => {
  await openSearch(page)
  await page.locator('[data-part="examples"] [data-component="RegistrationItem"]').first().getByRole('link').click()
  await expect(page.locator('[data-part="case"]')).toBeVisible()
  // The first registration of a case is the reference: go to the next one, which has a similarity.
  if (!(await page.locator('[data-part="similarity"]').count())) {
    await expect(page.locator('[data-part="case"]')).toContainText('a referência')
    await page.locator('[data-part="case"] [data-component="RegistrationItem"]').first().getByRole('link').click()
  }
  await expect(page.locator('[data-part="similarity"]')).toContainText(/\d+ de 100/)
  await expect(page.locator('[data-part="similarity"]')).toContainText('dedos coincidem')
})

test('an unknown registration shows the not-found state', async ({ page }) => {
  await openSearch(page, '/qualidade/inscricao/nao-existe')
  await expect(page.getByRole('heading', { name: 'Inscrição não encontrada.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voltar à busca' })).toBeVisible()
})

for (const mode of ['light', 'dark'] as const) {
  test(`no axe violations on the search and the detail (${mode})`, async ({ page }) => {
    await page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
    await openSearch(page)
    await page.mouse.move(0, 0)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.locator('[data-part="examples"] [data-component="RegistrationItem"]').first().getByRole('link').click()
    await expect(page.getByRole('heading', { name: 'Qualidade da coleta' })).toBeVisible()
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30000 })
    await page.mouse.move(0, 0)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

test.describe('in English', () => {
  test.use({ locale: 'en-US' })
  test('the search and the detail in English', async ({ page }) => {
    await openSearch(page)
    await expect(page.getByRole('heading', { name: 'Registration details', level: 2 })).toBeVisible()
    await expect(page.getByRole('searchbox', { name: 'Name or voter ID' })).toBeVisible()
    await page.locator('[data-part="examples"] [data-component="RegistrationItem"]').first().getByRole('link').click()
    await expect(page.getByRole('heading', { name: 'Collection quality', level: 3 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Compared with the zone and the state', level: 3 })).toBeVisible()
  })
})
