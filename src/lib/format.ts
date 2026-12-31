import { currentLocale } from '../i18n'

const formatters = new Map<string, Intl.NumberFormat>()

/**
 * A number in the current language's format: 1.376.180 in Portuguese, 1,376,180 in English. `options` as in
 * Intl.NumberFormat (decimals, percent…); the formatters are kept per locale and options.
 */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  const key = `${currentLocale()} ${JSON.stringify(options ?? {})}`
  let formatter = formatters.get(key)
  if (!formatter) formatters.set(key, (formatter = new Intl.NumberFormat(currentLocale(), options)))
  return formatter.format(value)
}

/** The voter ID with the 12-digit mask: 0000 0000 0000. Accepts the number with or without the mask. */
export function formatVoterId(voterId: string) {
  const digits = voterId.replace(/\D/g, '').padStart(12, '0').slice(-12)
  return digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')
}

/** The voter ID with the mask and the last 4 digits hidden: 0000 0000 ••••. */
export function maskVoterId(voterId: string) {
  return formatVoterId(voterId).replace(/\d{4}$/, '••••')
}
