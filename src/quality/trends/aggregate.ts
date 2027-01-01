import type { QualityRecord } from '../../data/qualityRecords'
import { type AreaQuality, type AreaRow, summarize } from '../aggregate'

/** The collection quality of one collection year. */
export type YearQuality = AreaQuality & { year: number }

const yearOf = (record: QualityRecord) => Number(record.collectedAt.slice(0, 4))

function groupBy<K>(records: QualityRecord[], keyOf: (record: QualityRecord) => K) {
  const groups = new Map<K, QualityRecord[]>()
  for (const record of records) {
    const key = keyOf(record)
    const group = groups.get(key)
    if (group) group.push(record)
    else groups.set(key, [record])
  }
  return groups
}

/** The registrations grouped by the year they were collected, the oldest first. Years with no collection are left out. */
export function qualityByYear(records: QualityRecord[]): YearQuality[] {
  return [...groupBy(records, yearOf)].map(([year, group]) => ({ ...summarize(String(year), group), year })).sort((a, b) => a.year - b.year)
}

/** One region's share to re-enroll in each year, for the chart by region. */
export type RegionSeries = { regionId: string; regionName: string }

/**
 * The share to re-enroll by year and region: the regions (in id order) and one row per year with the year and each
 * region's share (0 to 100; absent when the region had no collection that year).
 */
export function reenrollByRegionYear(records: QualityRecord[]) {
  const regions = new Map<string, RegionSeries>()
  for (const record of records) {
    if (!regions.has(record.regionId)) regions.set(record.regionId, { regionId: record.regionId, regionName: record.regionName })
  }
  const rows = [...groupBy(records, yearOf)]
    .sort(([a], [b]) => a - b)
    .map(([year, group]) => {
      const row: Record<string, string | number> = { year: String(year) }
      for (const [regionId, inRegion] of groupBy(group, (record) => record.regionId)) {
        row[regionId] = summarize(regionId, inRegion).reenrollPercent
      }
      return row
    })
  return { regions: [...regions.values()].sort((a, b) => a.regionId.localeCompare(b.regionId)), rows }
}

/** What the years say: the best and worst year (by the share within the parameters) and the change from first to last. */
export type TrendReading = {
  best: YearQuality
  worst: YearQuality
  first: YearQuality
  last: YearQuality
  /** Change in the share within the parameters from the first year to the last, in percentage points. */
  withinChange: number
}

/** Reads the trend; undefined with fewer than two years. Ties go to the earlier year. */
export function readTrend(years: YearQuality[]): TrendReading | undefined {
  if (years.length < 2) return undefined
  let best = years[0]
  let worst = years[0]
  for (const year of years) {
    if (year.withinPercent > best.withinPercent) best = year
    if (year.withinPercent < worst.withinPercent) worst = year
  }
  const first = years[0]
  const last = years[years.length - 1]
  return { best, worst, first, last, withinChange: Math.round((last.withinPercent - first.withinPercent) * 10) / 10 }
}

/** The metrics of the side-by-side comparison. `higherIsBetter` says which way is good (NFIQ: 1 is the best). */
export const COMPARED_METRICS = [
  { key: 'withinPercent', higherIsBetter: true },
  { key: 'faceAverage', higherIsBetter: true },
  { key: 'goodFingersAverage', higherIsBetter: true },
  { key: 'nfiqAverage', higherIsBetter: false },
] as const satisfies readonly { key: keyof AreaQuality; higherIsBetter: boolean }[]

export type ComparedMetric = (typeof COMPARED_METRICS)[number]['key']

/** The most areas compared side by side, and the fewest. */
export const MAX_COMPARED = 4
export const MIN_COMPARED = 2

/**
 * The areas picked for the comparison, in the order of `areas`: the picked keys still present (the layout's filters
 * may have removed some), at most MAX_COMPARED. With no choice yet (`picked` undefined): the worst and the best area.
 */
export function pickedAreas(areas: AreaRow[], picked: string[] | undefined): AreaRow[] {
  if (!picked) return areas.length < MIN_COMPARED ? areas : [areas[0], areas[areas.length - 1]]
  const keys = new Set(picked)
  return areas.filter((area) => keys.has(area.key)).slice(0, MAX_COMPARED)
}

/** How an area's metric compares with the average of all: the difference and whether it is better, worse or the same. */
export function versusAverage(area: AreaQuality, average: AreaQuality, metric: ComparedMetric) {
  const difference = Math.round((area[metric] - average[metric]) * 10) / 10
  const { higherIsBetter } = COMPARED_METRICS.find(({ key }) => key === metric)!
  const verdict: 'better' | 'worse' | 'same' = difference === 0 ? 'same' : difference > 0 === higherIsBetter ? 'better' : 'worse'
  return { difference, verdict }
}
