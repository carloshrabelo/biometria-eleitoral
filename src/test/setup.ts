import { changeLanguage } from 'i18next'
import '../i18n'

// jsdom's navigator says en-US; the tests check the Portuguese texts, like the e2e (playwright.config.ts).
await changeLanguage('pt')
