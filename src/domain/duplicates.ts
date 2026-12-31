import type { DuplicateMeasures, LevelReport, ReportRow } from '../data/schema'
import i18n from '../i18n'
import { formatNumber } from '../lib/format'
import { type Classification, classifyValues } from './reenrollment'
import { CLUSTER_COLOR, HEAT_GRADIENT } from './displays'
import type { LayerDisplay, LegendItem } from './types'

/** The slices of the zone's pie in the Ocorrências layer. */
export const DUPLICATES_COLOR = '#D96D00'
export const PLURALITIES_COLOR = '#D90000'

/** The choropleth classes, from the most occurrences to the fewest (red, orange, green). */
const TONS = ['#D90000', '#D96D00', '#89B000']

/** A choropleth class limit: "12 ocorrências". */
const occurrencesLabel = (value: number) => i18n.t('map:legend.occurrences', { count: value, value: formatNumber(value) })

/**
 * The level's areas by occurrences (groups of registrations of the same person): Jenks with 3 classes. The legend's
 * count is the registrations involved.
 */
export const classifyOccurrences = (rows: readonly ReportRow[]): Classification =>
  classifyValues(
    rows.map(({ id, duplicates }) => ({ key: id, value: duplicates.occurrences, counts: duplicates.registrations })),
    TONS,
    occurrencesLabel,
  )

/**
 * In a state, the Ocorrências shapes are the municipalities: each one sums the occurrences of its zones (the report's
 * rows, already filtered). `municipalityOf` gives a zone's municipality.
 */
export function classifyMunicipalOccurrences(rows: readonly ReportRow[], municipalityOf: (zoneId: string) => string | undefined) {
  return classifyValues(
    [...sumByMunicipality(rows, municipalityOf)].map(([key, sum]) => ({ key, value: sum.occurrences, counts: sum.registrations })),
    TONS,
    occurrencesLabel,
  )
}

/** The zones' measures summed by municipality (the report's rows, already filtered). */
export function sumByMunicipality(rows: readonly ReportRow[], municipalityOf: (zoneId: string) => string | undefined) {
  const byMunicipality = new Map<string, DuplicateMeasures>()
  for (const { id, duplicates } of rows) {
    const municipality = municipalityOf(id)
    if (!municipality) continue
    const sum = byMunicipality.get(municipality) ?? { occurrences: 0, duplicates: 0, pluralities: 0, registrations: 0 }
    byMunicipality.set(municipality, {
      occurrences: sum.occurrences + duplicates.occurrences,
      duplicates: sum.duplicates + duplicates.duplicates,
      pluralities: sum.pluralities + duplicates.pluralities,
      registrations: sum.registrations + duplicates.registrations,
    })
  }
  return byMunicipality
}

/** The slices of a zone's pie: its duplicates and pluralities. */
export const zoneSlices = ({ duplicates, pluralities }: { duplicates: number; pluralities: number }) => [
  { color: DUPLICATES_COLOR, value: duplicates, label: i18n.t('map:slices.duplicates') },
  { color: PLURALITIES_COLOR, value: pluralities, label: i18n.t('map:slices.pluralities') },
]

/**
 * The Ocorrências layer's legend in each display. Points: the slices of the zones' pies (duplicates and pluralities,
 * with the registrations of each at the level); clustering adds the cluster; the heat map, its scale; the areas, the
 * choropleth classes (in a state, of the municipalities).
 */
export function occurrenceItems(
  display: LayerDisplay,
  report: LevelReport | undefined,
  lowerLevel: boolean,
  municipalityOf: (zoneId: string) => string | undefined,
): LegendItem[] {
  if (!report) return []
  if (display === 'shape')
    return (lowerLevel ? classifyMunicipalOccurrences(report.rows, municipalityOf) : classifyOccurrences(report.rows)).items
  if (display === 'heat')
    return [
      {
        label: i18n.t('map:legend.heat'),
        color: `linear-gradient(to right, ${HEAT_GRADIENT.join(', ')})`,
        registrations: 0,
      },
    ]
  const slices = zoneSliceItems(report)
  if (display === 'cluster') return [...slices, { label: i18n.t('map:legend.cluster'), color: CLUSTER_COLOR, registrations: 0 }]
  return slices
}

/** The legend of the zones' pies: duplicates and pluralities, with the registrations of each at the level. */
function zoneSliceItems(report: LevelReport): LegendItem[] {
  const { duplicates, pluralities, registrations } = report.total.duplicates
  // Duplicates have two registrations per group; the rest belong to the pluralities.
  return [
    { label: i18n.t('map:legend.duplicates', { value: formatNumber(duplicates) }), color: DUPLICATES_COLOR, registrations: duplicates * 2 },
    {
      label: i18n.t('map:legend.pluralities', { value: formatNumber(pluralities) }),
      color: PLURALITIES_COLOR,
      registrations: registrations - duplicates * 2,
    },
  ]
}
