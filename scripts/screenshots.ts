// Takes the README screenshots from the running app (mock data only: invented voters, DiceBear faces), in both
// languages: English in docs/images/en, Portuguese in docs/images/pt. Each screen starts from a fixed saved state, with
// the animations off.
// Usage: pnpm screenshots [names…] (the app must be running: pnpm dev; SCREENSHOTS_URL changes the address).
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, devices, type Browser, type Page } from '@playwright/test'

const BASE_URL = process.env.SCREENSHOTS_URL ?? 'http://localhost:5173'
const OUT = resolve(import.meta.dirname, '../docs/images')

type Language = 'en' | 'pt'
type Device = 'desktop' | 'mobile'

/** A zone of Goiânia with the most pluralities: the analysis screens open it. */
const ZONE = {
  kind: 'office',
  id: '631',
  name: '135ª Zona Eleitoral (Goiânia)',
  number: 135,
  municipality: 'Goiânia',
  municipalityId: '5208707',
  stateId: '52',
  faceAverage: 65,
  fingerprintAverage: 91,
  fingerprintsAbove: 2,
  duplicates: 21,
  pluralities: 17,
}
const GOIAS = {
  kind: 'state',
  region: { kind: 'region', id: '5', abbr: 'CO', name: 'Centro-Oeste' },
  state: { kind: 'state', id: '52', abbr: 'GO', name: 'Goiás', region: '5' },
}

type MapState = {
  level?: unknown
  office?: unknown
  tab?: string
  top?: boolean
  occurrences?: 'points' | 'cluster' | 'heat' | 'shape'
}

/** The saved map: the level, the zone in analysis, the open tab and the layers (the rest as at first). */
const mapState = ({ level = { kind: 'country' }, office, tab = 'legend', top = false, occurrences = 'points' }: MapState) => ({
  state: {
    level,
    office,
    baseMap: 'streets',
    layers: [
      { id: 'top-pluralities', visible: top, opacity: 100, display: 'points' },
      { id: 'occurrences', visible: true, opacity: 65, display: occurrences, kinds: { duplicates: true, pluralities: true } },
      { id: 'offices', visible: false, opacity: 100 },
      { id: 'face-and-fingerprint', visible: !top, opacity: 65 },
      { id: 'face-only', visible: false, opacity: 65 },
      { id: 'fingerprint-only', visible: false, opacity: 65 },
    ],
    filters: { face: [0, 100], fingerprints: [0, 100], fingerprintCount: 0, failures: [] },
    tab,
  },
  version: 2,
})

type Shot = { name: string; path: string; device: Device; dark?: boolean; map?: MapState; ready?: (page: Page) => Promise<void> }

const SHOTS: Shot[] = [
  { name: 'map', path: '/mapa', device: 'desktop' },
  { name: 'map-top', path: '/mapa', device: 'desktop', map: { top: true } },
  { name: 'map-heat', path: '/mapa', device: 'desktop', dark: true, map: { occurrences: 'heat' } },
  { name: 'analysis', path: '/mapa', device: 'desktop', map: { level: GOIAS, office: ZONE, tab: 'analysis' } },
  { name: 'summary', path: '/resumo', device: 'desktop' },
  { name: 'cases', path: '/casos', device: 'desktop' },
  { name: 'case', path: '/casos/3PBIOGO1500003849', device: 'desktop' },
  { name: 'ranking', path: '/ranking', device: 'desktop' },
  { name: 'fingers', path: '/dedos', device: 'desktop' },
  { name: 'quality', path: '/qualidade', device: 'desktop' },
  { name: 'quality-comparison', path: '/qualidade/comparativo', device: 'desktop', dark: true },
  { name: 'quality-collections', path: '/qualidade/coletas', device: 'desktop' },
  { name: 'mobile-map', path: '/mapa', device: 'mobile', map: { tab: undefined } },
  {
    name: 'mobile-analysis',
    path: '/mapa',
    device: 'mobile',
    map: { level: GOIAS, office: ZONE, tab: 'analysis' },
    // On a phone the panel starts closed: the Análise tab opens it.
    ready: async (page) => {
      await page.getByRole('tab', { name: /^(Analysis|Análise)$/ }).click()
      await page.waitForTimeout(1200)
    },
  },
  { name: 'mobile-quality', path: '/qualidade', device: 'mobile', dark: true },
]

const only = process.argv.slice(2)

async function take(browser: Browser, shot: Shot, language: Language) {
  const context = await browser.newContext({
    ...(shot.device === 'mobile' ? devices['Pixel 7'] : { viewport: { width: 1440, height: 900 } }),
    locale: language === 'en' ? 'en-US' : 'pt-BR',
    reducedMotion: 'reduce',
    colorScheme: shot.dark ? 'dark' : 'light',
  })
  const saved = {
    'biometria-eleitoral:language': language,
    theme: shot.dark ? 'dark' : 'light',
    'biometria-eleitoral:map': JSON.stringify(mapState(shot.map ?? {})),
  }
  await context.addInitScript((entries) => {
    // Only on the first load: the app may change them afterwards.
    if (sessionStorage.getItem('screenshots')) return
    sessionStorage.setItem('screenshots', '1')
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value)
  }, saved)
  const page = await context.newPage()
  await page.goto(`${BASE_URL}${shot.path}`)
  await page.waitForLoadState('networkidle')
  // The map tiles, the charts and the lazy images.
  await page.waitForTimeout(shot.path === '/mapa' ? 2500 : 1200)
  await shot.ready?.(page)
  const folder = join(OUT, language)
  mkdirSync(folder, { recursive: true })
  await page.screenshot({ path: join(folder, `${shot.name}.png`) })
  await context.close()
  console.log(`${language}/${shot.name}.png`)
}

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' })
try {
  for (const shot of SHOTS.filter(({ name }) => !only.length || only.includes(name)))
    for (const language of ['en', 'pt'] as const) await take(browser, shot, language)
} finally {
  await browser.close()
}
