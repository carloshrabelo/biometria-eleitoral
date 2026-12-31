import type { LevelReport, ReportRow } from '../data/schema'
import { formatNumber } from '../lib/format'
import { type Classification, classifyValues } from './reenrollment'
import type { LegendItem } from './types'

/** The slices of the zone's pie in the Duplicidades layer. */
export const DUPLICATES_COLOR = '#D96D00'
export const PLURALITIES_COLOR = '#D90000'

/** The choropleth classes, from the most occurrences to the fewest (red, orange, green). */
const TONS = ['#D90000', '#D96D00', '#89B000']

/**
 * The level's areas by occurrences (groups of registrations of the same person): Jenks with 3 classes. The legend's
 * count is the registrations involved.
 */
export const classifyOccurrences = (rows: readonly ReportRow[]): Classification =>
  classifyValues(
    rows.map(({ id, duplicates }) => ({ key: id, value: duplicates.occurrences, counts: duplicates.registrations })),
    TONS,
    (value) => `${formatNumber(value)} ocorrências`,
  )

/** The slices of a zone's pie: its duplicates and pluralities. */
export const zoneSlices = ({ duplicates }: ReportRow) => [
  { color: DUPLICATES_COLOR, value: duplicates.duplicates, label: 'Duplicidades' },
  { color: PLURALITIES_COLOR, value: duplicates.pluralities, label: 'Pluralidades' },
]

/**
 * The Duplicidades layer's legend at the level: on the upper levels, the choropleth classes; in the state, the slices
 * of the zones' pies (duplicates and pluralities, with the registrations of each in the state).
 */
export function duplicateItems(report: LevelReport | undefined, lowerLevel: boolean): LegendItem[] {
  if (!report) return []
  if (!lowerLevel) return classifyOccurrences(report.rows).items
  const { duplicates, pluralities, registrations } = report.total.duplicates
  // Duplicates have two registrations per group; the rest belong to the pluralities.
  return [
    { label: `Duplicidades (${formatNumber(duplicates)})`, color: DUPLICATES_COLOR, registrations: duplicates * 2 },
    { label: `Pluralidades (${formatNumber(pluralities)})`, color: PLURALITIES_COLOR, registrations: registrations - duplicates * 2 },
  ]
}
