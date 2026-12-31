import 'i18next'
import type { resources } from './resources'

// Typed keys: t('map:layers.title') only compiles if the key exists in the Portuguese texts.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: (typeof resources)['pt']
  }
}
