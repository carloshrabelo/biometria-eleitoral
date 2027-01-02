import type { DuplicateMeasures, LevelReport, ReportRow } from '../data/schema'
import i18n from '../i18n'
import { formatNumber } from '../lib/format'
import { type Classification, classifyValues } from './reenrollment'
import { CLUSTER_COLOR, HEAT_GRADIENT } from './displays'
import type { LayerDisplay, LegendItem, OccurrenceKinds } from './types'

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

/** The Ocorrências layer's kinds at first: both kinds of occurrences. */
export const ALL_KINDS: OccurrenceKinds = { duplicates: true, pluralities: true }

/** How many zones the Top 10 Pluralidades layer marks. */
export const TOP_ZONES = 10

/**
 * The measures with only the chosen kinds: the other kind counts zero. Duplicates have two registrations each, so the
 * rest of the registrations are the pluralities'.
 */
export function keepKinds(measures: DuplicateMeasures, kinds: OccurrenceKinds): DuplicateMeasures {
  const duplicates = kinds.duplicates ? measures.duplicates : 0
  const pluralities = kinds.pluralities ? measures.pluralities : 0
  const registrations =
    (kinds.duplicates ? measures.duplicates * 2 : 0) + (kinds.pluralities ? measures.registrations - measures.duplicates * 2 : 0)
  return { occurrences: duplicates + pluralities, duplicates, pluralities, registrations }
}

/** The report's rows with only the chosen kinds. */
export const rowsWithKinds = (rows: readonly ReportRow[], kinds: OccurrenceKinds): ReportRow[] =>
  rows.map((row) => ({ ...row, duplicates: keepKinds(row.duplicates, kinds) }))

/** The zones with the most pluralities (ties: the most duplicates), the first ones ranked from 1; none without any. */
export function topPluralities<T extends { id: string; pluralities: number; duplicates: number }>(zones: readonly T[], count = TOP_ZONES) {
  return zones
    .filter((zone) => zone.pluralities > 0)
    .sort((a, b) => b.pluralities - a.pluralities || b.duplicates - a.duplicates || a.id.localeCompare(b.id))
    .slice(0, count)
    .map((zone, index) => ({ zone, rank: index + 1 }))
}

/** The slices of a zone's pie: its duplicates and pluralities, only the chosen kinds. */
export const zoneSlices = ({ duplicates, pluralities }: { duplicates: number; pluralities: number }, kinds: OccurrenceKinds = ALL_KINDS) =>
  [
    kinds.duplicates && { color: DUPLICATES_COLOR, value: duplicates, label: i18n.t('map:slices.duplicates') },
    kinds.pluralities && { color: PLURALITIES_COLOR, value: pluralities, label: i18n.t('map:slices.pluralities') },
  ].filter((slice) => !!slice)

/** The marks of the Top 10 Pluralidades layer: the institutional blue, apart from the pies' reds. */
export const TOP_COLOR = '#2D3776'

/**
 * The Ocorrências layer's legend in each display. Points: the slices of the zones' pies (duplicates and pluralities,
 * with the registrations of each at the level, each with its eye); clustering adds the cluster; the heat map, its scale;
 * the areas, the choropleth classes (in a state, of the municipalities) of the kinds shown.
 */
export function occurrenceItems(
  display: LayerDisplay,
  report: LevelReport | undefined,
  lowerLevel: boolean,
  municipalityOf: (zoneId: string) => string | undefined,
  kinds: OccurrenceKinds = ALL_KINDS,
): LegendItem[] {
  if (!report) return []
  // The kinds' items, with their eyes, in every display: in the heat and the areas, after the scale or the classes.
  const slices = zoneSliceItems(report, kinds)
  // In the areas and the heat, the kinds come first, without the pie colours (the map has no pies there); the classes
  // or the scale follow, below a line.
  const kindItems = slices.map((item) => ({ ...item, color: '' }))
  const belowLine = (items: LegendItem[]) => items.map((item, index) => ({ ...item, separated: index === 0 }))
  if (display === 'shape') {
    const rows = rowsWithKinds(report.rows, kinds)
    return [...kindItems, ...belowLine((lowerLevel ? classifyMunicipalOccurrences(rows, municipalityOf) : classifyOccurrences(rows)).items)]
  }
  if (display === 'heat')
    return [
      ...kindItems,
      ...belowLine([
        { label: i18n.t('map:legend.heat'), color: `linear-gradient(to right, ${HEAT_GRADIENT.join(', ')})`, registrations: 0 },
      ]),
    ]
  // The cluster below a line: it is no kind, it groups them.
  if (display === 'cluster')
    return [...slices, { label: i18n.t('map:legend.cluster'), color: CLUSTER_COLOR, registrations: 0, separated: true }]
  return slices
}

/** The legend of the zones' pies: duplicates and pluralities, with the registrations of each; a hidden one says so. */
function zoneSliceItems(report: LevelReport, kinds: OccurrenceKinds): LegendItem[] {
  const { duplicates, pluralities, registrations } = report.total.duplicates
  // Duplicates have two registrations per group; the rest belong to the pluralities.
  return [
    {
      label: i18n.t('map:legend.duplicates', { value: formatNumber(duplicates) }),
      color: DUPLICATES_COLOR,
      registrations: duplicates * 2,
      kind: 'duplicates',
      hidden: !kinds.duplicates,
    },
    {
      label: i18n.t('map:legend.pluralities', { value: formatNumber(pluralities) }),
      color: PLURALITIES_COLOR,
      registrations: registrations - duplicates * 2,
      kind: 'pluralities',
      hidden: !kinds.pluralities,
    },
  ]
}

/**
 * A mark's radius in the Top 10 Pluralidades layer: the first the largest, the tenth the smallest, in even steps.
 */
export const topRadius = (rank: number, count = TOP_ZONES) =>
  TOP_RADIUS.smallest + ((count - rank) / Math.max(1, count - 1)) * (TOP_RADIUS.largest - TOP_RADIUS.smallest)

const TOP_RADIUS = { largest: 22, smallest: 9 }

/** The legend of the Top 10 Pluralidades layer: the ranked marks; clustering adds the cluster, below a line. */
export const topItems = (display: LayerDisplay = 'points'): LegendItem[] => [
  { label: i18n.t('map:legend.top', { count: TOP_ZONES }), color: TOP_COLOR, registrations: 0 },
  ...(display === 'cluster' ? [{ label: i18n.t('map:legend.topCluster'), color: CLUSTER_COLOR, registrations: 0, separated: true }] : []),
]
