import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** Waits for the Qualidade data: no chart busy any more. */
async function loaded(page: Page) {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30000 })
}

test('Evolução reads the trend and shows the quality year by year', async ({ page }) => {
  await page.goto('/qualidade/evolucao')
  await expect(page.getByRole('heading', { name: 'Evolução da qualidade', level: 2 })).toBeVisible()
  await loaded(page)
  await expect(page.locator('[data-part="reading"]')).toContainText('O melhor ano foi')
  await expect(page.getByRole('heading', { name: 'A recadastrar por região', level: 2 })).toBeVisible()
  const years = page.getByRole('table', { name: 'Qualidade da coleta por ano' })
  await expect(years.locator('tbody tr').first()).toBeVisible()
  expect(await years.locator('tbody tr').count()).toBeGreaterThan(5)
})

test('Evolução has no region chart when a region is chosen', async ({ page }) => {
  await page.goto('/qualidade/evolucao')
  await loaded(page)
  await page.locator('[data-part="filters"]').getByRole('combobox').first().click()
  await page.getByRole('option').nth(1).click()
  await expect(page.locator('[data-part="reading"]')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A recadastrar por região' })).toBeHidden()
})

test('Comparativo puts 2 to 4 areas side by side against the average', async ({ page }) => {
  await page.goto('/qualidade/comparativo')
  await loaded(page)
  await expect(page.locator('[data-part="areas"]')).toBeVisible()
  const section = page.locator('[data-part="side-by-side"]')
  await expect(section.getByRole('heading', { name: 'Lado a lado' })).toBeVisible()
  const table = section.getByRole('table', { name: 'As áreas escolhidas e a diferença para a média de todas' })
  // By default the worst and the best region, and the average.
  await expect(section.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await expect(table.locator('tbody tr')).toHaveCount(3)
  await expect(table.locator('tbody tr').last()).toContainText('Média de todas')

  // Up to four: then the others are disabled.
  for (const box of await section.getByRole('checkbox', { checked: false }).all()) {
    if ((await section.getByRole('checkbox', { checked: true }).count()) >= 4) break
    await box.check()
  }
  await expect(table.locator('tbody tr')).toHaveCount(5)
  await expect(section.getByRole('checkbox', { checked: false }).first()).toBeDisabled()

  // Fewer than two: a message instead of the comparison.
  const checked = section.getByRole('checkbox', { checked: true })
  while ((await checked.count()) > 1) await checked.first().uncheck()
  await expect(section.getByText('Escolha pelo menos 2 áreas.')).toBeVisible()
  await expect(table).toBeHidden()

  // By state: 27 choices, the worst and the best again.
  await section.getByRole('combobox', { name: 'Comparar' }).click()
  await page.getByRole('option', { name: 'UF' }).click()
  await expect(section.getByRole('checkbox')).toHaveCount(27)
  await expect(section.getByRole('checkbox', { checked: true })).toHaveCount(2)
})

for (const mode of ['light', 'dark'] as const) {
  for (const path of ['/qualidade/evolucao', '/qualidade/comparativo']) {
    test(`no axe violations on ${path} (${mode})`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
      await page.goto(path)
      await loaded(page)
      await page.mouse.move(0, 0)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations).toEqual([])
    })
  }
}

test.describe('in English', () => {
  test.use({ locale: 'en-US' })

  test('the Evolution and Comparison pages speak English', async ({ page }) => {
    await page.goto('/qualidade/evolucao')
    await expect(page.getByRole('heading', { name: 'Quality over time', level: 2 })).toBeVisible()
    await loaded(page)
    await expect(page.locator('[data-part="reading"]')).toContainText('The best year was')
    await page.goto('/qualidade/comparativo')
    await loaded(page)
    await expect(page.getByRole('heading', { name: 'Side by side' })).toBeVisible()
    await expect(page.getByText('Average of all').first()).toBeVisible()
  })
})
