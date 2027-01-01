import { expect, type Page, test as base } from '@playwright/test'

/**
 * The e2e's `test`: Playwright's, with one check on every test, whatever the spec: no missing translation (src/i18n logs
 * them in development). Every spec imports `test` and `expect` from here.
 */
export const test = base.extend<{ translations: void }>({
  translations: [
    async ({ page }: { page: Page }, use: () => Promise<void>) => {
      const missing: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error' && message.text().startsWith('Missing translation')) missing.push(message.text())
      })
      await use()
      expect([...new Set(missing)]).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
