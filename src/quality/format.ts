import i18n from '../i18n'
import { formatNumber } from '../lib/format'

/** The Qualidade pages' numbers: one decimal, and the same as a percentage. */
export const decimal = (value: number | string) => formatNumber(Number(value), { maximumFractionDigits: 1 })
export const percent = (value: number | string) => `${decimal(value)}%`

/** The pagination's labels, in the current language. */
export const pageLabels = (type: 'page' | 'first' | 'previous' | 'next' | 'last', number: number | undefined, selected: boolean) =>
  type === 'page'
    ? i18n.t(selected ? 'reports:quality.pages.page' : 'reports:quality.pages.goTo', { number })
    : i18n.t(`reports:quality.pages.${type}`)
