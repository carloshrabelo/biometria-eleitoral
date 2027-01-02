import type { ReenrollmentGroups } from '../data/schema'
import i18n from '../i18n'
import { formatNumber } from '../lib/format'
import type { LayerId, LegendItem, Totals } from './types'

/**
 * The re-enrollment: each area has four groups of voters that do not overlap (`ReenrollmentGroups`), and the four
 * indicators of the `nsdp` come from them.
 */

/** The indicators: Face ou Digital, Face e Digital, Somente Face and Somente Digital. */
export type Indicator = 'faceOrFingerprint' | 'faceAndFingerprint' | 'face' | 'fingerprint'

/** An `nsdp` item: the area (`key`), how many to re-enroll and to keep, the total and the percent (2.26 = 2.26%). */
export type ItemNsdp = { key: string; reenroll: number; keep: number; total: number; percent: number }

/** The items of each indicator, one per area of the level. */
export type Nsdp = Record<Indicator, ItemNsdp[]>

export const INDICATORS: readonly Indicator[] = ['faceOrFingerprint', 'faceAndFingerprint', 'face', 'fingerprint']

/**
 * The legend's re-enrollment layers and the indicator each one shows: the composition (face and fingerprint) and each
 * one alone. Face ou Digital has no layer (it is what the others add up to); it stays as the popup's and totals' "below
 * the thresholds".
 */
export const LAYER_INDICATOR = {
  'face-and-fingerprint': 'faceAndFingerprint',
  'face-only': 'face',
  'fingerprint-only': 'fingerprint',
} as const satisfies Partial<Record<LayerId, Indicator>>

export type ReenrollmentLayer = keyof typeof LAYER_INDICATOR

export const isReenrollmentLayer = (id: LayerId): id is ReenrollmentLayer => id in LAYER_INDICATOR

/** How many to re-enroll per indicator: the union (any problem), the intersection, bad face, bad fingerprint. */
const REENROLL: Record<Indicator, (groups: ReenrollmentGroups) => number> = {
  faceOrFingerprint: ({ faceOnly, fingerprintOnly, both }) => faceOnly + fingerprintOnly + both,
  faceAndFingerprint: ({ both }) => both,
  face: ({ faceOnly, both }) => faceOnly + both,
  fingerprint: ({ fingerprintOnly, both }) => fingerprintOnly + both,
}

export const groupsTotal = ({ faceOnly, fingerprintOnly, both, none }: ReenrollmentGroups) => faceOnly + fingerprintOnly + both + none

/** The indicator's item for the area. `percent` with two decimal places, in percentage points. */
export function nsdpItem(indicator: Indicator, key: string, groups: ReenrollmentGroups): ItemNsdp {
  const total = groupsTotal(groups)
  const reenroll = REENROLL[indicator](groups)
  return {
    key,
    reenroll,
    keep: total - reenroll,
    total,
    percent: total > 0 ? Math.round((reenroll / total) * 10_000) / 100 : 0,
  }
}

/** The `nsdp` of a level's areas: the four indicators, with one item per area. */
export function buildNsdp(areas: { key: string; groups: ReenrollmentGroups }[]): Nsdp {
  const nsdp = {} as Nsdp
  for (const indicator of INDICATORS) nsdp[indicator] = areas.map(({ key, groups }) => nsdpItem(indicator, key, groups))
  return nsdp
}

/** The popup and totals numbers: below the thresholds is Face ou Digital; face and fingerprint each count both bad. */
export function totalsFromGroups(groups: ReenrollmentGroups): Totals {
  return {
    totalVoters: groupsTotal(groups),
    aboveThresholds: groups.none,
    belowThresholds: REENROLL.faceOrFingerprint(groups),
    faceAndFingerprint: REENROLL.faceAndFingerprint(groups),
    fingerprint: REENROLL.fingerprint(groups),
    face: REENROLL.face(groups),
  }
}

/** Recadastrar and Não Recadastrar, the slices of the zone's pie. */
export const REENROLL_COLOR = '#CC3333'
export const KEEP_COLOR = '#445843'

/** The choropleth shades, from the highest percentage to the lowest, starting at `#b71c1c`. */
const TONS = ['#b71c1c', '#e53935', '#e57373', '#ef9a9a', '#ffcdd2']

/** A percentage (2.26 = 2.26%) with two decimal places, in the current language: 2,26% or 2.26%. */
const formatPercent = (percent: number) =>
  formatNumber(percent / 100, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Jenks natural breaks (Fisher-Jenks, like geostats' `getClassJenks`): the class limits, from the lowest value to the
 * highest, `classes + 1` numbers. Fewer distinct values than classes reduces the classes.
 */
export function naturalBreaks(values: readonly number[], classes: number): number[] {
  const data = [...values].sort((a, b) => a - b)
  const n = data.length
  if (n === 0) return []
  const k = Math.max(1, Math.min(classes, new Set(data).size))
  // limits[l][j]: where (1-based) the last class starts in the best split of the first l values into j classes.
  const limits = Array.from({ length: n + 1 }, () => new Array<number>(k + 1).fill(0))
  const variances = Array.from({ length: n + 1 }, () => new Array<number>(k + 1).fill(Infinity))
  for (let j = 1; j <= k; j++) {
    limits[1][j] = 1
    variances[1][j] = 0
  }
  for (let l = 2; l <= n; l++) {
    let sum = 0
    let sumOfSquares = 0
    let variance = 0
    for (let m = 1; m <= l; m++) {
      const start = l - m + 1
      const value = data[start - 1]
      sum += value
      sumOfSquares += value * value
      variance = sumOfSquares - (sum * sum) / m
      const previous = start - 1
      if (previous === 0) continue
      for (let j = 2; j <= k; j++) {
        if (variances[l][j] >= variance + variances[previous][j - 1]) {
          limits[l][j] = start
          variances[l][j] = variance + variances[previous][j - 1]
        }
      }
    }
    limits[l][1] = 1
    variances[l][1] = variance
  }
  const breaks = new Array<number>(k + 1).fill(0)
  breaks[0] = data[0]
  breaks[k] = data[n - 1]
  let end = n
  for (let j = k; j >= 2; j--) {
    breaks[j - 1] = data[limits[end][j] - 2]
    end = limits[end][j] - 1
  }
  return breaks
}

/** An indicator's classification at the level: the legend (highest value to lowest) and each area's class. */
export type Classification = { items: LegendItem[]; classOf: Map<string, number> }

/**
 * Classifies the areas by value: Jenks with `tons.length` classes (with up to that many areas, one fewer than them).
 * The label is the range, and the count is the sum of `counts` over the class's areas.
 */
export function classifyValues(
  areas: readonly { key: string; value: number; counts: number }[],
  tons: readonly string[],
  format: (value: number) => string,
): Classification {
  const n = areas.length
  const breaks = naturalBreaks(
    areas.map(({ value }) => value),
    n <= tons.length ? n - 1 : tons.length,
  )
  const k = breaks.length - 1
  if (k < 1) return { items: [], classOf: new Map() }
  // A value's ascending class (0 = lowest values): the first upper limit it does not exceed.
  const ascendingClass = (value: number) => {
    const index = breaks.slice(1).findIndex((limit) => value <= limit)
    return index === -1 ? k - 1 : index
  }
  const colors = Array.from({ length: k }, (_, i) => tons[k === 1 ? 0 : Math.round((i * (tons.length - 1)) / (k - 1))])
  const legend: LegendItem[] = Array.from({ length: k }, (_, i) => {
    const c = k - 1 - i
    return { label: `${format(breaks[c])} – ${format(breaks[c + 1])}`, color: colors[i], registrations: 0 }
  })
  const classOf = new Map<string, number>()
  for (const area of areas) {
    const index = k - 1 - ascendingClass(area.value)
    classOf.set(area.key, index)
    legend[index].registrations += area.counts
  }
  return { items: legend, classOf }
}

/**
 * Classifies the areas by percentage: Jenks with 5 classes, like geostats. The label is the range ("2,26% – 2,80%"),
 * and the count is the voters to re-enroll in the class's areas.
 */
export const classify = (items: readonly ItemNsdp[]): Classification =>
  classifyValues(
    items.map(({ key, percent, reenroll }) => ({ key, value: percent, counts: reenroll })),
    TONS,
    formatPercent,
  )

/** The legend of the zone's pie: Recadastrar and Não Recadastrar, with the indicator's totals in the state. */
export function pieLegend(item: ItemNsdp | undefined): LegendItem[] {
  return [
    { label: i18n.t('map:legend.reenroll'), color: REENROLL_COLOR, registrations: item?.reenroll ?? 0 },
    { label: i18n.t('map:legend.keep'), color: KEEP_COLOR, registrations: item?.keep ?? 0 },
  ]
}

/**
 * The legend items of a re-enrollment layer at the level: on the upper levels, the choropleth classes; in the state
 * (`nsdp` with the state's item), Recadastrar and Não Recadastrar, the slices of the zones' pies.
 */
export function layerItems(id: ReenrollmentLayer, nsdp: Nsdp, lowerLevel: boolean): LegendItem[] {
  const items = nsdp[LAYER_INDICATOR[id]]
  return lowerLevel ? pieLegend(items[0]) : classify(items).items
}
