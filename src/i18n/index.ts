import i18n, { changeLanguage, t, use as withPlugin } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import { storageKey } from '../store/storage'
import { resources } from './resources'

export type Language = keyof typeof resources

/** The languages of the switch in the header. */
export const LANGUAGES: readonly { code: Language; short: string; name: string }[] = [
  { code: 'pt', short: 'PT', name: 'Português' },
  { code: 'en', short: 'EN', name: 'English' },
]

/** The chosen language, kept only when the user picks one; until then, the browser's. */
const LANGUAGE_KEY = storageKey('language')

void withPlugin(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    ns: Object.keys(resources.pt),
    defaultNS: 'common',
    // Any language other than Portuguese gets English.
    fallbackLng: 'en',
    supportedLngs: Object.keys(resources),
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    detection: { order: ['localStorage', 'navigator'], lookupLocalStorage: LANGUAGE_KEY, caches: [] },
    interpolation: { escapeValue: false },
    // In development (and so in the e2e), a key missing in the language is an error in the console.
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (languages, namespace, key) => console.error(`Missing translation: ${namespace}:${key} (${languages.join(', ')})`),
  })

// In development, an edited text file reaches the open page: the new texts go into i18next (initialized only once, so
// without this the page would show the keys of the texts added since it loaded).
if (import.meta.hot)
  import.meta.hot.accept('./resources', (module) => {
    if (!module) return
    for (const [language, namespaces] of Object.entries((module as unknown as { resources: typeof resources }).resources))
      for (const [namespace, messages] of Object.entries(namespaces)) i18n.addResourceBundle(language, namespace, messages, true, true)
    void changeLanguage(i18n.language)
  })

/** The current language: pt or en (pt-BR becomes pt; any other language, en). */
export const currentLanguage = (): Language => (i18n.resolvedLanguage?.startsWith('pt') ? 'pt' : 'en')

/** The locale of the numbers and dates in the current language. */
export const currentLocale = () => (currentLanguage() === 'pt' ? 'pt-BR' : 'en-US')

/** Switches the language and keeps the choice. */
export function chooseLanguage(language: Language) {
  localStorage.setItem(LANGUAGE_KEY, language)
  return changeLanguage(language)
}

// The page follows the language: <html lang>, the title and the description.
function syncDocument() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = currentLocale()
  document.title = t('common:app.title')
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('common:app.description'))
}
i18n.on('languageChanged', syncDocument)
syncDocument()

export default i18n
