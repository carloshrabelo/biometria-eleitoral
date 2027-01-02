import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** Opens the panel on the given tab, going by the tab's aria-expanded, which changes at once (the panel animates). */
async function openTab(page: Page, tabName: string) {
  const tab = page.getByRole('tab', { name: tabName })
  if ((await tab.getAttribute('aria-expanded')) !== 'true') await tab.click()
  await expect(tab).toHaveAttribute('aria-expanded', 'true')
}

/**
 * Drills down once on the map: clicks the middle of the free part of the map (48px margin, 128px on the right for the
 * tabs), moving a little at a time if that point falls outside every area, and uses the Drill down of the popup that
 * opens. Returns the area's name ("Centro-Oeste", "Goiás"…).
 */
async function drillDown(page: Page) {
  const popup = page.getByRole('dialog')
  await page.waitForTimeout(500)
  const mapBox = (await page.getByRole('region', { name: 'Mapa', exact: true }).boundingBox())!
  const middle = { x: mapBox.x + 48 + (mapBox.width - 48 - 128) / 2, y: mapBox.y + mapBox.height / 2 }
  for (let step = 0; step < 12 && !(await popup.count()); step++) {
    await page.mouse.click(middle.x + step * 14, middle.y + step * 8)
    await page.waitForTimeout(150)
  }
  const name = ((await popup.getAttribute('aria-label')) ?? (await popup.locator('h2, h3').first().textContent()) ?? '').replace(
    /^.*?:\s*/,
    '',
  )
  await popup.getByRole('button', { name: 'Drill down' }).click()
  await expect(popup).toBeHidden()
  return name.trim()
}

for (const mode of ['light', 'dark'] as const) {
  for (const state of ['open', 'collapsed'] as const) {
    test(`no axe violations (${mode}, panel ${state})`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem('theme', theme), mode)
      await page.goto('/')
      await expect(page.getByRole('region', { name: 'Mapa', exact: true })).toBeVisible()
      // The selected tab opens and collapses the panel.
      const tab = page.getByRole('tab', { selected: true })
      if ((await tab.getAttribute('aria-expanded')) !== String(state === 'open')) await tab.click()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations).toEqual([])
    })
  }
}

for (const tab of ['Legenda', 'Análise', 'Dashboard']) {
  test(`no axe violations in the ${tab} panel`, async ({ page }) => {
    await page.goto('/')
    await openTab(page, tab)
    await expect(page.getByRole('heading', { name: tab, level: 2 })).toBeVisible()
    // On a phone the tab moves when the panel opens and the pointer lands on the panel (opening the chart tooltip).
    await page.mouse.move(0, 0)
    // While the level's report loads, the old numbers stay dimmed; and the panel fades in: axe would read the text
    // with too little contrast.
    await expect(page.locator('#side-panel [aria-busy="true"]')).toHaveCount(0, { timeout: 30000 })
    await page.waitForFunction(() =>
      (document.getElementById('side-panel')?.getAnimations({ subtree: true }) ?? []).every(({ playState }) => playState !== 'running'),
    )
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })
}

test('moves between the tabs and collapses the panel leaving only the buttons, with no close button', async ({ page }) => {
  await page.goto('/')
  await openTab(page, 'Análise')
  await expect(page.getByRole('heading', { name: 'Análise' })).toBeVisible()

  await page.getByRole('tab', { name: 'Análise' }).click()
  await expect(page.getByRole('heading', { name: 'Análise' })).toBeHidden()
  await expect(page.getByRole('tab')).toHaveCount(4)
  for (const tab of await page.getByRole('tab').all()) await expect(tab).toBeVisible()

  await expect(page.getByRole('button', { name: /painel$/ })).toHaveCount(0)

  await page.getByRole('tab', { name: 'Legenda' }).click()
  await expect(page.getByRole('heading', { name: 'Legenda' })).toBeVisible()
})

test('shows the panels with the mock data', async ({ page }) => {
  await page.goto('/')
  await openTab(page, 'Legenda')
  // Top 10 Pluralidades comes first (above everything on the map), off; then Ocorrências, on. In Áreas it shows the
  // occurrence classes of the regions, from the level's report.
  await expect(page.locator('[data-part="layer"]').nth(0)).toHaveAttribute('data-id', 'top-pluralities')
  await expect(page.locator('[data-part="layer"]').nth(1)).toHaveAttribute('data-id', 'occurrences')
  await expect(page.getByRole('checkbox', { name: 'Ocorrências' })).toBeChecked()
  await page.getByRole('group', { name: 'Exibição de Ocorrências' }).getByRole('button', { name: 'Áreas' }).click()
  await expect(page.getByText(/^\d[\d.]* ocorrências – [\d.]+ ocorrências/).first()).toBeVisible()

  // The analysis starts from the zone: pick the state and look up the zone.
  await openTab(page, 'Análise')
  await page.getByRole('combobox', { name: 'UF', exact: true }).click()
  await page.getByRole('option', { name: 'GO', exact: true }).click()
  await page.getByRole('combobox', { name: 'Zona eleitoral' }).click()
  await page.getByRole('combobox', { name: 'Buscar zona eleitoral' }).fill('Goiânia')
  await page.getByRole('option').first().click()
  await expect(page.getByRole('combobox', { name: 'Zona eleitoral' })).toContainText('Goiânia')

  // The zone's cases, the most urgent first (duplicate or plural): each has more than one registration; the
  // biometrics only from the second one on.
  await expect(page.getByRole('heading', { name: /^(Duplicidade|Pluralidade) 1 de \d+$/ })).toBeVisible()
  const registrations = page.getByRole('article')
  expect(await registrations.count()).toBeGreaterThan(1)
  await expect(registrations.first()).toContainText(/\d{4} \d{4} ••••/)
  // Each photo as good as the face's collection score: the same CSS filter as the Coletas' pictures.
  const photo = registrations.first().locator('[data-part="photo"]')
  const score = Number(await photo.getAttribute('data-score'))
  const loss = (100 - score) / 100
  await expect(photo).toHaveCSS(
    'filter',
    `blur(${Math.round(loss * 40) / 10}px) saturate(${Math.round((1 - loss * 0.9) * 100) / 100}) opacity(${Math.round((1 - loss * 0.65) * 100) / 100})`,
  )
  // The values tables for screen readers take no room: the panel's scroll ends with the last registration.
  for (const box of await page.locator('[data-component="ValuesTable"]').all())
    expect((await box.boundingBox())?.height ?? 0).toBeLessThanOrEqual(1)
  // Similarity and signature in tabs, the same in every registration; the first is the similarity reference. The
  // collection quality lives in the Qualidade module.
  const tabsOf = (n: number) => registrations.nth(n).getByRole('tab')
  await expect(tabsOf(0)).toHaveText(['Semelhança', 'Assinatura'])
  await expect(registrations.nth(0).getByRole('tabpanel')).toContainText('Referência da comparação')
  await expect(registrations.nth(1).getByRole('tabpanel')).toContainText(/\d+ de 10 dedos bateram/)
  await expect(registrations.nth(1).getByRole('tabpanel').getByRole('table')).toContainText(/bateu/)
  await tabsOf(1).filter({ hasText: 'Assinatura' }).click()
  for (const n of [0, 1]) {
    await expect(tabsOf(n).filter({ hasText: 'Assinatura' })).toHaveAttribute('aria-selected', 'true')
    await expect(registrations.nth(n).getByRole('img', { name: /^Assinatura de .+ \(ilustrativa\)$/ })).toBeVisible()
  }
  // The arrows switch tabs, in all of them, moving the focus along.
  await page.keyboard.press('ArrowLeft')
  await expect(tabsOf(1).filter({ hasText: 'Semelhança' })).toBeFocused()
  await expect(tabsOf(0).filter({ hasText: 'Semelhança' })).toHaveAttribute('aria-selected', 'true')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
  // The page does not scroll: only the panel does.
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)

  await page.getByRole('button', { name: 'Próxima duplicidade' }).click()
  await expect(page.getByRole('heading', { name: /^Duplicidade 2 de \d+$/ })).toBeVisible()

  // The zone and the cases stay stuck; pinning hands the sticky over to the first person, in the list itself.
  const pinned = page.locator('[data-component="AnalysisPanel"] [data-part="first-registration"]')
  const header = page.locator('[data-component="AnalysisPanel"] [data-part="sticky-header"]')
  await expect(pinned).toHaveCSS('position', 'static')
  await expect(header).toHaveCSS('position', 'sticky')
  const pinButton = page.getByRole('button', { name: 'Fixar a primeira pessoa no topo' })
  await pinButton.click()
  await expect(pinned).toHaveCSS('position', 'sticky')
  await expect(header).toHaveCSS('position', 'static')
  await expect(pinButton).toHaveAttribute('aria-pressed', 'true')
  const first = page.getByRole('article').first()
  await page
    .getByRole('tabpanel', { name: 'Análise' })
    .locator('[data-part="content"]')
    .evaluate((scroll) => scroll.scrollTo({ top: scroll.scrollHeight }))
  await expect(first).toBeInViewport()
  await pinButton.click()
  await expect(pinButton).toHaveAttribute('aria-pressed', 'false')
  await expect(pinned).toHaveCSS('position', 'static')
  await expect(header).toHaveCSS('position', 'sticky')
})

test('drills down through the area popup, from Brasil to the municipality and the office, and back through the breadcrumb', async ({
  page,
}) => {
  await page.goto('/')
  const track = page.getByRole('navigation', { name: 'Nível do mapa' })
  await expect(track).toHaveText('Brasil')
  // Above the state, the zones' pies are only seen: the click hits the area (popup).

  // The map fits each area in the middle of the free part (48px margin, and 128px on the right because of the tabs).
  const mapBox = (await page.getByRole('region', { name: 'Mapa', exact: true }).boundingBox())!
  const middle = { x: mapBox.x + 48 + (mapBox.width - 48 - 128) / 2, y: mapBox.y + mapBox.height / 2 }
  const popup = page.getByRole('dialog')

  // Clicking an area opens the popup; the drill down goes through it. The middle of Brasil is in the Centro-Oeste.
  await page.waitForTimeout(500)
  await page.mouse.click(middle.x, middle.y)
  await expect(popup).toHaveAccessibleName('Região: Centro-Oeste')
  await expect(popup).toContainText('Total de eleitores')
  await expect(popup.getByRole('button', { name: 'Drill up' })).toBeDisabled()
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
  await popup.getByRole('button', { name: 'Drill down' }).click()
  await expect(track).toHaveText(/Brasil.*Centro-Oeste/)
  await expect(popup).toBeHidden()

  const state = await drillDown(page)
  await expect(track).toHaveText(new RegExp(`Brasil.*Centro-Oeste.*${state}$`))

  // Drilled down into a state, the Análise uses its state: no state picker.
  await openTab(page, 'Análise')
  await expect(page.getByRole('combobox', { name: 'UF', exact: true })).toHaveCount(0)
  if ((page.viewportSize()?.width ?? 0) < 768) await page.getByRole('tab', { name: 'Análise' }).click()

  // Without the pies (the offices start off), clicking the shape of the open state opens its popup, with only the drill up.
  await openTab(page, 'Legenda')
  await page.getByRole('checkbox', { name: 'Ocorrências' }).uncheck()
  await page.getByRole('checkbox', { name: 'Recadastro (Face e Digital)' }).uncheck()
  if ((page.viewportSize()?.width ?? 0) < 768) await page.getByRole('tab', { name: 'Legenda' }).click()
  // The middle of the fitted view may fall outside the outline (DF sits inside Goiás): finds a point inside the state.
  for (let step = 0; step < 10 && !(await popup.count()); step++) {
    await page.mouse.click(middle.x - step * 12, middle.y + step * 6)
    await page.waitForTimeout(100)
  }
  await expect(popup).toHaveAccessibleName(`Estado: ${state}`)
  await expect(popup.getByRole('button', { name: 'Drill down' })).toBeDisabled()
  await popup.getByRole('button', { name: 'Drill up' }).click()
  await expect(track).toHaveText(/Brasil.*Centro-Oeste$/)
  await expect(popup).toBeHidden()

  // The heatmap follows the level (there is a single source; swapping the source left it with the previous points).
  await openTab(page, 'Legenda')
  await page.getByRole('checkbox', { name: 'Ocorrências' }).check()
  const occurrencesDisplay = page.getByRole('group', { name: 'Exibição de Ocorrências' })
  await occurrencesDisplay.getByRole('button', { name: 'Mapa de calor' }).click()
  await occurrencesDisplay.getByRole('button', { name: 'Pontos' }).click()
  await track.getByRole('button', { name: 'Brasil' }).click()
  await expect(track).toHaveText('Brasil')
})

test('the filters open in a second drawer beside the panel, with a badge, and change the legend numbers', async ({ page }) => {
  await page.goto('/')
  await openTab(page, 'Legenda')
  const total = page.getByText('Total de eleitores').locator('..')
  await expect(total).toContainText('20.491.512')
  const button = page.getByRole('button', { name: /^Filtros/ })
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  const drawer = page.getByRole('region', { name: 'Filtros' })
  await expect(drawer).toBeVisible()
  // It is not a tab: the panel stays on the Legenda.
  await expect(page.getByRole('tab', { name: 'Legenda' })).toHaveAttribute('aria-selected', 'true')
  await page.mouse.move(0, 0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await drawer.getByRole('slider', { name: /Número de digitais/ }).press('ArrowRight')
  await drawer.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByRole('button', { name: 'Filtros (1 aplicado)' })).toBeVisible()
  // On desktop the legend sits beside the drawer and changes at once; on a phone the drawer covers the panel.
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await total.scrollIntoViewIfNeeded()
    await expect(total).toBeInViewport()
    await expect(total).not.toContainText('20.491.512')
  }
  // Esc closes the drawer and gives the focus back to the button.
  await drawer.getByRole('button', { name: 'Limpar todos' }).focus()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(button).toBeFocused()
  await expect(total).not.toContainText('20.491.512')

  // Clearing and applying goes back to the consolidated report, with no badge; the X closes.
  // Clearing all applies at once (no Aplicar needed).
  await button.click()
  await drawer.getByRole('button', { name: 'Limpar todos' }).click()
  await expect(page.getByRole('button', { name: 'Filtros', exact: true })).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Aplicar' })).toBeDisabled()
  await drawer.getByRole('button', { name: 'Fechar os filtros' }).click()
  await expect(drawer).toBeHidden()
  await expect(total).toContainText('20.491.512')

  // With the panel collapsed the drawer opens alone, and the button stays clickable beside it (a covered click fails).
  await page.getByRole('tab', { name: 'Legenda' }).click()
  await button.click()
  await expect(drawer).toBeInViewport()
  await button.click()
  await expect(drawer).toBeHidden()
})

test('the analysis follows the filters: fetches again, shows the loading and warns about the zone outside the filters', async ({
  page,
}) => {
  await page.goto('/')
  await openTab(page, 'Análise')
  await page.getByRole('combobox', { name: 'UF', exact: true }).click()
  await page.getByRole('option', { name: 'GO', exact: true }).click()
  await page.getByRole('combobox', { name: 'Zona eleitoral' }).click()
  await page.getByRole('combobox', { name: 'Buscar zona eleitoral' }).fill('Goiânia')
  await page.getByRole('option').first().click()
  await expect(page.getByRole('heading', { name: /^(Duplicidade|Pluralidade) 1 de \d+$/ })).toBeVisible()
  // Before each registration's name, the zone tag: its number in the case (the map pin's), repeated if already seen.
  const tags = page.locator('[data-component="RegistrationCard"] [data-part="zone-tag"]')
  await expect(tags.first()).toHaveText('Pino 1')
  const numeros = (await tags.allInnerTexts()).map((text) => Number(text.replace(/\D/g, '')))
  numeros.forEach((numero, i) => expect(numero).toBeLessThanOrEqual(Math.max(0, ...numeros.slice(0, i)) + 1))

  // Maximum face 0: no zone passes. The request goes out again (with the loading) and the zone is outside the filters.
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const drawer = page.getByRole('region', { name: 'Filtros' })
  await drawer.getByRole('slider', { name: 'Pontuação da face, máxima' }).press('Home')
  // The loading lasts the simulated latency: the wait starts before the click, so as not to miss the window.
  const analysis = page.locator('[data-component="AnalysisPanel"]')
  await Promise.all([
    analysis.locator('[data-part="loading"]').waitFor({ state: 'attached' }),
    drawer.getByRole('button', { name: 'Aplicar' }).click(),
  ])
  await drawer.getByRole('button', { name: 'Fechar os filtros' }).click()
  const fora = analysis.locator('[data-part="out-of-filters"]')
  await expect(fora).toContainText('Zona fora dos filtros')
  await expect(fora).toContainText('1ª Zona Eleitoral (Goiânia)')
  await expect(page.getByRole('combobox', { name: 'Zona eleitoral' })).toBeDisabled()
  await expect(analysis).toHaveAttribute('aria-busy', 'false')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  // Clearing the filters from there fetches again and goes back to the zone's occurrences.
  await fora.getByRole('button', { name: 'Limpar os filtros' }).click()
  await expect(page.getByRole('heading', { name: /^(Duplicidade|Pluralidade) 1 de \d+$/ })).toBeVisible()
})

test('each legend layer is an accordion, with the button on the right and disabled when the layer is off', async ({ page }) => {
  await page.goto('/')
  await openTab(page, 'Legenda')
  const layer = page.locator('[data-part="layer"][data-id="occurrences"]')
  const content = layer.locator('[data-part="layer-content"]')
  const display = layer.getByRole('group', { name: 'Exibição de Ocorrências' })
  await expect(display).toBeVisible()
  // The button sits to the right of the on/off checkbox.
  const box = await layer.getByRole('checkbox', { name: 'Ocorrências' }).boundingBox()
  const button = await layer.getByRole('button', { name: 'Recolher Ocorrências' }).boundingBox()
  expect(button!.x).toBeGreaterThan(box!.x + box!.width)
  await layer.getByRole('button', { name: 'Recolher Ocorrências' }).click()
  await expect(layer.getByRole('button', { name: 'Expandir Ocorrências' })).toHaveAttribute('aria-expanded', 'false')
  await expect(content).toHaveAttribute('inert', '')
  await expect.poll(async () => (await content.boundingBox())?.height).toBe(0)
  await layer.getByRole('button', { name: 'Expandir Ocorrências' }).click()
  await expect(display).toBeVisible()
  // When off, the accordion closes and the button is disabled.
  await layer.getByRole('checkbox', { name: 'Ocorrências' }).uncheck()
  await expect(layer.getByRole('button', { name: 'Expandir Ocorrências' })).toBeDisabled()
  await expect.poll(async () => (await content.boundingBox())?.height).toBe(0)
})

test('Ocorrências comes first with four displays and its kinds; the offices only show in a state', async ({ page }) => {
  await page.goto('/')
  await openTab(page, 'Legenda')
  const offices = page.getByRole('checkbox', { name: 'Cartórios eleitorais' })
  await expect(offices).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Recadastro (Face e Digital)' })).toBeChecked()
  // Ocorrências: points, grouping (cluster), heatmap or areas, each with its own legend.
  const occurrences = page.locator('[data-part="layer"][data-id="occurrences"]')
  // Toggle buttons with icons: only one pressed.
  const display = page.getByRole('group', { name: 'Exibição de Ocorrências' })
  await expect(display.getByRole('button', { name: 'Pontos' })).toHaveAttribute('aria-pressed', 'true')
  await expect(occurrences.getByRole('listitem')).toHaveText([/^Duplicidades/, /^Pluralidades/])
  await display.getByRole('button', { name: 'Agrupamento' }).click()
  await expect(display.getByRole('button', { name: 'Agrupamento' })).toHaveAttribute('aria-pressed', 'true')
  await expect(display.getByRole('button', { name: 'Pontos' })).toHaveAttribute('aria-pressed', 'false')
  await expect(occurrences.getByRole('listitem')).toHaveText([/^Duplicidades/, /^Pluralidades/, /^Zonas agrupadas/])
  await display.getByRole('button', { name: 'Mapa de calor' }).click()
  await expect(occurrences.getByRole('listitem')).toHaveText([/^Duplicidades/, /^Pluralidades/, /^Densidade de ocorrências/])
  await display.getByRole('button', { name: 'Áreas' }).click()
  await expect(occurrences.getByRole('listitem').nth(2)).toHaveText(/ocorrências – /)
  await display.getByRole('button', { name: 'Pontos' }).click()
  // The kinds: each legend item's eye, both open at first; closing one locks the other open, and its item fades.
  const pluralities = occurrences.getByRole('button', { name: 'Exibir pluralidades' })
  const duplicates = occurrences.getByRole('button', { name: 'Exibir duplicidades' })
  await expect(pluralities).toHaveAttribute('aria-pressed', 'true')
  await pluralities.click()
  await expect(pluralities).toHaveAttribute('aria-pressed', 'false')
  await expect(occurrences.locator('li[data-kind="pluralities"]')).toHaveAttribute('data-hidden', 'true')
  await expect(duplicates).toBeDisabled()
  await pluralities.click()
  await expect(duplicates).toBeEnabled()
  // Top 10 Pluralidades: a layer of its own, off at first, above Ocorrências; turned on, it is kept on reload.
  const top = page.locator('[data-part="layer"][data-id="top-pluralities"]')
  const topBox = top.getByRole('checkbox', { name: 'Top 10 pluralidades' })
  await expect(topBox).not.toBeChecked()
  await topBox.check()
  await expect(top.getByRole('listitem')).toHaveText([/^Posição no top 10/])
  await expect(top.getByRole('button', { name: 'Enquadrar Top 10 pluralidades' })).toBeVisible()
  // Its displays: points or clusters, the cluster added to its legend.
  const topDisplay = top.getByRole('group', { name: 'Exibição de Top 10 pluralidades' })
  await expect(topDisplay.getByRole('button')).toHaveCount(2)
  await topDisplay.getByRole('button', { name: 'Agrupamento' }).click()
  await expect(top.getByRole('listitem')).toHaveText([/^Posição no top 10/, /^Zonas agrupadas/])
  await topDisplay.getByRole('button', { name: 'Pontos' }).click()
  await page.reload()
  await openTab(page, 'Legenda')
  await expect(topBox).toBeChecked()
  await topBox.uncheck()
  // Each layer has the fit button beside the opacity.
  await expect(occurrences.getByRole('button', { name: 'Enquadrar Ocorrências' })).toBeVisible()
  // The re-enrollment layers paint the regions by Jenks classes of the percentage (one fewer than the 5 regions).
  const faceAndFingerprint = page.locator('[data-part="layer"][data-id="face-and-fingerprint"]')
  await expect(faceAndFingerprint.getByRole('listitem')).toHaveText(Array(4).fill(/^\d+,\d{2}% – \d+,\d{2}%/))
  // On a phone the open panel covers the popup: collapses it before the drill down.
  await page.getByRole('tab', { name: 'Legenda' }).click()

  await drillDown(page)
  await drillDown(page)
  await openTab(page, 'Legenda')
  await expect(offices).not.toBeChecked()
  // In a state, the zones are pies: the legend shows Recadastrar and Não Recadastrar.
  const slices = page.locator('[data-part="layer"][data-id="face-and-fingerprint"]')
  await expect(slices.getByRole('listitem')).toHaveText([/^Recadastrar/, /^Não Recadastrar/])
  // The Ocorrências areas are the municipalities, by classes of their zones' occurrences.
  await display.getByRole('button', { name: 'Áreas' }).click()
  await expect(occurrences.getByRole('listitem').nth(2)).toHaveText(/ocorrências – /)
  // Hovering a municipality shows its tooltip, like the pies': the name, the layer and the slices.
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await page.getByRole('checkbox', { name: 'Recadastro (Face e Digital)' }).uncheck()
    const box = (await page.getByRole('region', { name: 'Mapa', exact: true }).boundingBox())!
    const tip = page.locator('[data-part="pie-tooltip"]')
    for (let step = 0; step < 30 && !(await tip.count()); step++) {
      await page.mouse.move(box.x + box.width * 0.25 + step * 9, box.y + box.height * 0.4 + step * 5)
      await page.waitForTimeout(80)
    }
    await expect(tip).toContainText('Ocorrências')
    await expect(tip).toContainText('Duplicidades')
    // Clicking it opens its popup: the voters of its zones, its occurrences and its zones, each one to the Análise.
    await page.mouse.down()
    await page.mouse.up()
    const popup = page.getByRole('dialog', { name: /^Município: / })
    await expect(popup).toBeVisible()
    await expect(popup.getByRole('button', { name: 'Drill down' })).toBeDisabled()
    await expect(popup.getByRole('heading', { name: /^Ocorrências: \d/ })).toBeVisible()
    await expect(popup.getByRole('heading', { name: /^Zonas eleitorais \(\d+\)$/ })).toBeVisible()
    await expect(
      popup
        .getByText(/Total de eleitores/)
        .locator('xpath=..')
        .locator('dd'),
    ).not.toHaveText('0')
    expect((await new AxeBuilder({ page }).include('[data-component="AreaPopup"]').analyze()).violations).toEqual([])
    const analyze = popup.getByRole('button', { name: /^Analisar: \d+ª Zona Eleitoral/ }).first()
    const zone = ((await analyze.getAttribute('aria-label')) ?? '').replace(/^Analisar: /, '')
    await analyze.click()
    await expect(popup).toBeHidden()
    await expect(page.getByRole('tab', { name: 'Análise' })).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#side-panel')).toContainText(zone.replace(/\s*\(.*$/, ''))
    await openTab(page, 'Legenda')
    await page.getByRole('checkbox', { name: 'Recadastro (Face e Digital)' }).check()
  }
  await page.getByRole('navigation', { name: 'Nível do mapa' }).getByRole('button', { name: 'Centro-Oeste' }).click()
  await expect(offices).toHaveCount(0)
})

test('the Mapa de fundo panel switches the map background through the thumbnails', async ({ page }) => {
  const tiles: string[] = []
  page.on('request', (request) => tiles.push(request.url()))
  await page.goto('/')
  await openTab(page, 'Mapa de fundo')
  const options = page.getByRole('group', { name: 'Mapa de fundo' }).getByRole('radio')
  await expect(options).toHaveCount(7)
  await expect(page.getByRole('radio', { name: 'Ruas', exact: true })).toBeChecked()

  await page.locator('label', { hasText: 'Satélite' }).click()
  await expect(page.getByRole('radio', { name: 'Satélite', exact: true })).toBeChecked()
  // The map requests the satellite tiles beyond the thumbnail (zoom 4, x 5, y 8).
  await expect.poll(() => tiles.some((url) => url.includes('World_Imagery') && !url.endsWith('/tile/4/8/5'))).toBe(true)
})

test('the drill-down level is kept in storage: it comes back on reload, outside the URL', async ({ page }) => {
  await page.goto('/')
  const track = page.getByRole('navigation', { name: 'Nível do mapa' })
  const region = await drillDown(page)
  const state = await drillDown(page)
  const ate = (...names: string[]) => new RegExp(`${names.join('.*')}$`)
  await expect(track).toHaveText(ate('Brasil', region, state))
  // The level is not in the address: the map page is always /mapa.
  await expect(page).toHaveURL(/\/mapa$/)

  await page.reload()
  await expect(track).toHaveText(ate('Brasil', region, state))
  // Fitting shows the open state, without going back to Brasil.
  await page.getByRole('button', { name: 'Enquadrar o nível atual' }).click()
  await expect(track).toHaveText(ate(state))
})

test('the area zoom zooms in to the dragged rectangle and turns itself off', async ({ page }) => {
  // The zoom of the requested OpenStreetMap tiles (/z/x/y.png).
  const zooms: number[] = []
  page.on('request', (request) => {
    const zoom = /tile\.openstreetmap\.org\/(\d+)\//.exec(request.url())?.[1]
    if (zoom) zooms.push(Number(zoom))
  })
  await page.goto('/')
  await expect.poll(() => zooms.length).toBeGreaterThan(0)
  const antes = Math.max(...zooms)

  const button = page.getByRole('button', { name: 'Zoom por área' })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  const mapBox = page.locator('[data-component="MapView"]')
  const box = (await mapBox.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 30, y + 20, { steps: 5 })
  await page.mouse.up()

  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => Math.max(...zooms)).toBeGreaterThan(antes + 2)

  // Esc turns it off without zooming.
  await button.click()
  await page.keyboard.press('Escape')
  await expect(button).toHaveAttribute('aria-pressed', 'false')
})

test('the triage lists the cases, filters, opens a case and saves the status', async ({ page }) => {
  await page.goto('/casos')
  await expect(page.getByRole('navigation', { name: 'Páginas' }).getByRole('link', { name: 'Casos' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  const progress = page.locator('[data-part="progress"]')
  await expect(progress).toHaveText(/^Analisados 0 de [\d.]+$/, { timeout: 30000 })
  await page.getByRole('combobox', { name: 'Falhas' }).click()
  await page.getByRole('option', { name: 'Indício de fraude' }).click()
  await page.keyboard.press('Escape')
  const rows = page.locator('tbody tr')
  await expect(rows.first().locator('[data-failure]')).toHaveAttribute('data-failure', 'fraud')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  const currentCase = rows.first().getByRole('link')
  const id = (await currentCase.textContent())!.trim()
  await currentCase.click()
  await expect(page).toHaveURL(new RegExp(`/casos/${id}$`))
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toContainText(id)
  await expect(page.locator('[data-differs]').first()).toBeVisible()
  await page.getByRole('combobox', { name: 'Situação' }).click()
  await page.getByRole('option', { name: 'Fraude confirmada' }).click()
  await page.getByRole('textbox', { name: 'Nota' }).fill('Fotos diferentes')
  await page.getByRole('button', { name: 'Salvar triagem' }).click()
  await expect(page.getByText('Triagem salva.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await page.getByRole('navigation', { name: 'Páginas' }).getByRole('link', { name: 'Casos' }).click()
  await expect(progress).toHaveText(/^Analisados 1 de /, { timeout: 30000 })
})

test('the map filter stays on the map: the cases page has its own, kept apart', async ({ page }) => {
  await page.goto('/mapa')
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const drawer = page.getByRole('region', { name: 'Filtros' })
  const failures = drawer.getByRole('combobox', { name: 'Falhas' })
  await failures.click()
  await page.getByRole('option', { name: 'Indício de fraude' }).click()
  // The list stays open while picking; a click on the field closes it (Esc would also close the drawer).
  await failures.click()
  await drawer.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByRole('button', { name: 'Filtros (1 aplicado)' })).toBeVisible()

  const pages = page.getByRole('navigation', { name: 'Páginas' })
  await pages.getByRole('link', { name: 'Casos' }).click()
  const caseFilters = page.locator('[data-component="CasesPage"] [data-part="filters"]')
  await expect(caseFilters).not.toContainText('Indício de fraude')
  await expect(page.locator('tbody [data-failure]').first()).toBeVisible({ timeout: 30000 })
  // The page's own failure filter, kept under its own key; the map's stays applied.
  await page.getByRole('combobox', { name: 'Falhas' }).click()
  await page.getByRole('option', { name: 'Recadastro' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('tbody [data-failure]').first()).toHaveAttribute('data-failure', 'reenrollment')
  const storedKeys = await page.evaluate(() => Object.keys(localStorage).sort())
  expect(storedKeys).toEqual(expect.arrayContaining(['biometria-eleitoral:cases:filters', 'biometria-eleitoral:map']))
  await pages.getByRole('link', { name: 'Mapa' }).click()
  await expect(page.getByRole('button', { name: 'Filtros (1 aplicado)' })).toBeVisible()
})

test('the header leads to the summary and the ranking, accessible, and the false match changes the case failure', async ({ page }) => {
  await page.goto('/resumo')
  const pages = page.getByRole('navigation', { name: 'Páginas' })
  await expect(pages.getByRole('link', { name: 'Resumo' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: /^Triagem: analisados 0 de/ })).toBeVisible({ timeout: 30000 })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await pages.getByRole('link', { name: 'Ranking' }).click()
  const top = page.locator('[data-ranking="top-pluralities"] tbody tr')
  await expect(top).toHaveCount(10, { timeout: 30000 })
  // The map of the zones: every zone with cases as a dot, the first ones numbered.
  await expect(page.locator('[data-component="RankingMap"] canvas').first()).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // Marking every registration but the reference as a false match leaves the case with only false matches.
  await page.goto('/casos')
  await page.locator('tbody tr').first().getByRole('link').click()
  const falseMatchBoxes = page.getByRole('checkbox', { name: /: falso duplicado$/ })
  await expect(falseMatchBoxes.first()).toBeVisible({ timeout: 30000 })
  for (const box of await falseMatchBoxes.all()) await box.check()
  await expect(page.locator('header [data-component="FailureChip"]')).toHaveAttribute('data-failure', 'falseMatch')
})

test('see on map leaves an action for the map, which opens the case in the Análise and clears the action', async ({ page }) => {
  await page.goto('/casos')
  await page.locator('tbody tr').first().getByRole('link').click()
  const id = (await page.getByRole('main').getByRole('heading', { level: 1 }).locator('.font-mono').textContent())!.trim()
  await page.getByRole('button', { name: 'Ver no mapa' }).click()
  await expect(page).toHaveURL(/\/mapa$/)
  await expect(page.getByRole('tab', { name: 'Análise' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#duplicates').locator('..')).toContainText(id, { timeout: 30000 })
  expect(await page.evaluate(() => localStorage.getItem('biometria-eleitoral:map:action'))).toBeNull()

  // Closing the Análise forgets the office: it opens blank again.
  await page.getByRole('tab', { name: 'Legenda' }).click()
  await page.getByRole('tab', { name: 'Análise' }).click()
  await expect(page.getByRole('combobox', { name: 'Zona eleitoral' })).not.toContainText(/Zona/)
})

test('the Qualidade module: overview, comparison by area and the collections, with the filters shared', async ({ page }) => {
  await page.goto('/resumo')
  const modules = page.getByRole('navigation', { name: 'Páginas' })
  await expect(modules.getByRole('list', { name: 'Batimento biométrico' }).getByRole('link')).toHaveCount(5)
  await modules.getByRole('list', { name: 'Qualidade da biometria' }).getByRole('link', { name: 'Qualidade' }).click()
  await expect(page).toHaveURL(/\/qualidade$/)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'Qualidade da biometria', level: 1 })).toBeVisible()
  const sections = page.getByRole('navigation', { name: 'Seções da qualidade' })
  await expect(sections.getByRole('link', { name: 'Visão geral' })).toHaveAttribute('aria-current', 'page')
  await expect(main.getByRole('heading', { name: 'Histograma da qualidade' })).toBeVisible({ timeout: 30000 })
  await page.mouse.move(0, 0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // Comparativo: by region, the five regions; by state, 27, paged.
  await sections.getByRole('link', { name: 'Comparativo' }).click()
  await expect(page).toHaveURL(/\/qualidade\/comparativo$/)
  const areas = page.locator('[data-part="areas"] tbody tr')
  await expect(areas).toHaveCount(5)
  await page.getByRole('combobox', { name: 'Ver por' }).click()
  await page.getByRole('option', { name: 'UF', exact: true }).click()
  await expect(main.getByRole('heading', { name: 'Qualidade por uf' })).toBeVisible()
  await expect(areas).toHaveCount(10)

  // Coletas: the face and ten fingerprints, the pictures blurred as their scores drop; the worst come first.
  await sections.getByRole('link', { name: 'Coletas' }).click()
  const cards = page.locator('[data-component="CollectionCard"]')
  await expect(cards).toHaveCount(12)
  await expect(cards.first().locator('[data-component="FingerprintImage"]')).toHaveCount(10)
  await expect(cards.first()).not.toHaveAttribute('data-verdict', 'ok')
  const filters = await cards
    .first()
    .locator('[data-component="FingerprintImage"]')
    .evaluateAll((svgs) => svgs.map((svg) => (svg as SVGElement).style.filter))
  expect(filters.every((filter) => /blur\(.+\) saturate\(.+\) opacity\(.+\)/.test(filter))).toBe(true)
  await page.mouse.move(0, 0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // The region (in the layout) narrows every section, and each choice comes back on the next visit.
  await page.getByRole('combobox', { name: 'Região' }).click()
  await page.getByRole('option', { name: 'Norte' }).click()
  await sections.getByRole('link', { name: 'Comparativo' }).click()
  await expect(areas).toHaveCount(7)
  await page.reload()
  await expect(areas).toHaveCount(7, { timeout: 30000 })
  expect(await page.evaluate(() => localStorage.getItem('biometria-eleitoral:quality-comparison:filters'))).toContain('"level":"state"')

  // The old address of the quality page leads to the module.
  await page.goto('/digitais')
  await expect(page).toHaveURL(/\/qualidade$/)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('the display text expands on the chosen button and collapses on the one left', async ({ page }) => {
    await page.goto('/mapa')
    await openTab(page, 'Legenda')
    const display = page.getByRole('group', { name: 'Exibição de Ocorrências' })
    await expect(display.locator('.label-expand')).toHaveText('Pontos')
    await display.getByRole('button', { name: 'Áreas' }).click()
    // The one left keeps its text while it collapses, then becomes an icon button; the chosen one expands.
    await expect(display.locator('.label-collapse')).toHaveText('Pontos')
    await expect(display.locator('.label-expand')).toHaveText('Áreas')
    await expect(display.locator('.label-collapse')).toHaveCount(0)
    await expect(display.getByRole('button', { name: 'Pontos' })).toHaveAttribute('aria-pressed', 'false')
    await display.getByRole('button', { name: 'Pontos' }).click()
  })
})

test('the theme is a swap: the sun turns into the moon, the page goes dark and the choice stays', async ({ page }) => {
  await page.goto('/resumo')
  const swap = page.getByRole('button', { name: 'Tema escuro' })
  await expect(swap).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await swap.click()
  await expect(swap).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.locator('[data-component="ThemeSwap"]')).toHaveAttribute('data-mode', 'dark')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Tema escuro' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Tema escuro' }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test.describe('in English', () => {
  test.use({ locale: 'en-US' })

  test('the browser language picks English; the switch goes to Portuguese and keeps the choice', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await expect(page).toHaveTitle('Electoral Biometrics')
    const languages = page.getByRole('group', { name: 'Language' })
    await expect(languages.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: 'Summary' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Map level' })).toHaveText('Brazil')
    await openTab(page, 'Legend')
    await expect(page.getByRole('checkbox', { name: 'Occurrences' })).toBeChecked()
    // As in the panel tests: the report loaded and the panel done fading in, before axe reads the contrast.
    await page.mouse.move(0, 0)
    await expect(page.locator('#side-panel [aria-busy="true"]')).toHaveCount(0, { timeout: 30000 })
    await page.waitForFunction(() =>
      (document.getElementById('side-panel')?.getAnimations({ subtree: true }) ?? []).every(({ playState }) => playState !== 'running'),
    )
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    await languages.getByRole('button', { name: 'Português' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
    await expect(page.getByRole('navigation', { name: 'Páginas' }).getByRole('link', { name: 'Resumo' })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: 'Ocorrências' })).toBeChecked()
    await page.reload()
    await expect(page.getByRole('group', { name: 'Idioma' }).getByRole('button', { name: 'Português' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  for (const [path, heading] of [
    ['/resumo', 'Summary'],
    ['/casos', 'Cases'],
    ['/ranking', 'Ranking'],
    ['/qualidade', 'Biometric quality'],
  ] as const) {
    test(`the ${path} page in English, with no Portuguese left and no axe violations`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 }).first()).toContainText(heading)
      await page.waitForLoadState('networkidle')
      // Accented words are a sign of untranslated text; names of people, states and municipalities are excluded (the
      // capitalised "São" of São Paulo; the verb is lower case).
      const text = await page.getByRole('main').innerText()
      const leftovers = (text.match(/\b(de|da|do|dos|das|não|são|eleitores|inscrições|zona|casos?)\b/gi) ?? []).filter(
        (word) => !/^(da|de|do|dos|das)$/i.test(word) && word !== 'São',
      )
      expect(leftovers).toEqual([])
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  }
})
