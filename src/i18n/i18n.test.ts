import { afterEach, describe, expect, it } from 'vitest'
import { formatNumber } from '../lib/format'
import { changeLanguage, t } from 'i18next'
import { chooseLanguage, currentLanguage, currentLocale } from './index'
import { placeName } from './places'
import { resources } from './resources'

/** Every key path of a namespace, as "a.b.c". */
const keys = (messages: object, prefix = ''): string[] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [prefix + key] : keys(value as object, `${prefix}${key}.`),
  )

describe('i18n', () => {
  afterEach(async () => {
    localStorage.clear()
    await changeLanguage('pt')
  })

  it('English has exactly the Portuguese keys in every namespace', () => {
    for (const [namespace, messages] of Object.entries(resources.pt))
      expect(keys(resources.en[namespace as keyof typeof resources.en]).sort(), namespace).toEqual(keys(messages).sort())
  })

  it('switching the language keeps the choice and moves the page, the numbers and the places along', async () => {
    await chooseLanguage('en')
    expect(localStorage.getItem('biometria-eleitoral:language')).toBe('en')
    expect(currentLanguage()).toBe('en')
    expect(currentLocale()).toBe('en-US')
    expect(document.documentElement.lang).toBe('en-US')
    expect(document.title).toBe('Electoral Biometrics')
    expect(formatNumber(1376180)).toBe('1,376,180')
    expect(placeName({ kind: 'country' })).toBe('Brazil')
    expect(placeName({ kind: 'region', id: '5', name: 'Centro-Oeste' })).toBe('Central-West')
    expect(placeName({ kind: 'state', id: '52', name: 'Goiás' })).toBe('Goiás')
    expect(placeName({ kind: 'office', name: '1ª Zona Eleitoral (Goiânia)', number: 1, municipality: 'Goiânia' })).toBe(
      'Electoral zone 1 (Goiânia)',
    )

    await chooseLanguage('pt')
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(formatNumber(1376180)).toBe('1.376.180')
    expect(placeName({ kind: 'region', id: '5', name: 'Centro-Oeste' })).toBe('Centro-Oeste')
  })

  it('a regional variant counts as its language, and any other language becomes English', async () => {
    await changeLanguage('pt-BR')
    expect(currentLanguage()).toBe('pt')
    await changeLanguage('es')
    expect(currentLanguage()).toBe('en')
  })
})

describe('plurals', () => {
  it('zero is plural in Portuguese, as in English', async () => {
    const voters = (count: number) => t('map:legend.voters', { count, value: String(count) })
    expect([0, 1, 2].map(voters)).toEqual(['0 eleitores', '1 eleitor', '2 eleitores'])
    await changeLanguage('en')
    expect([0, 1, 2].map(voters)).toEqual(['0 voters', '1 voter', '2 voters'])
    await changeLanguage('pt')
  })
})
