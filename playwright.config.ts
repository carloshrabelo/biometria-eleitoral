import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests (`pnpm e2e`), in `e2e/`. Locally they use the installed Chrome; on CI, Playwright's Chromium
 * (`pnpm exec playwright install --with-deps chromium`). `CI=1 pnpm e2e` runs as on CI.
 * With a `pnpm dev` already running (Vite won't start two for the same project): `E2E_PORT=5173 pnpm e2e`.
 */
const PORT = Number(process.env.E2E_PORT ?? 5180)
const CI = !!process.env.CI

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    ...(CI ? {} : { channel: 'chrome' }),
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'], ...(CI ? {} : { channel: 'chrome' }) } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
})
