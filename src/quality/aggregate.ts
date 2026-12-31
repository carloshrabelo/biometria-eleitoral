import { goodFingers, QUALITY_VERDICT_ORDER, type QualityVerdict } from '../domain/biometrics'
import type { QualityRecord } from '../data/qualityRecords'
import i18n from '../i18n'
import { placeName } from '../i18n/places'

/** The quality of the collections of an area (a region, a state or a zone). */
export type AreaQuality = {
  key: string
  registrations: number
  faceAverage: number
  goodFingersAverage: number
  nfiqAverage: number
  /** Share within the parameters and to re-enroll, 0 to 100. */
  withinPercent: number
  reenrollPercent: number
  verdicts: Record<QualityVerdict, number>
}

export type AreaLevel = 'region' | 'state' | 'zone'

/** An area of the grouping: its totals and one of its registrations, to name it. */
export type AreaRow = AreaQuality & { level: AreaLevel; sample: QualityRecord }

const AREA_KEY: Record<AreaLevel, (record: QualityRecord) => string> = {
  region: (record) => record.regionId,
  state: (record) => record.stateId,
  zone: (record) => record.zoneId,
}

/** The area's name in the current language, from one of its registrations: read at render time, never kept. */
export function areaName({ level, sample }: Pick<AreaRow, 'level' | 'sample'>) {
  if (level === 'region') return placeName({ kind: 'region', id: sample.regionId, name: sample.regionName })
  if (level === 'state') return sample.stateAbbr
  return `${i18n.t('common:zoneOfMunicipality', { number: sample.zoneNumber, municipality: sample.municipality })}/${sample.stateAbbr}`
}

const round = (value: number) => Math.round(value * 10) / 10
const emptyVerdicts = () => Object.fromEntries(QUALITY_VERDICT_ORDER.map((verdict) => [verdict, 0])) as Record<QualityVerdict, number>

/** The registrations grouped by area, the worst first (the largest share to re-enroll). */
export function qualityByArea(records: QualityRecord[], level: AreaLevel): AreaRow[] {
  const areas = new Map<string, QualityRecord[]>()
  for (const record of records) {
    const key = AREA_KEY[level](record)
    const area = areas.get(key) ?? areas.set(key, []).get(key)!
    area.push(record)
  }
  return [...areas]
    .map(([key, group]): AreaRow => ({ ...summarize(key, group), level, sample: group[0] }))
    .sort((a, b) => b.reenrollPercent - a.reenrollPercent || b.registrations - a.registrations)
}

/** The totals of a set of registrations. */
export function summarize(key: string, records: QualityRecord[]): AreaQuality {
  const verdicts = emptyVerdicts()
  let face = 0
  let good = 0
  let nfiq = 0
  let fingers = 0
  for (const record of records) {
    verdicts[record.verdict]++
    face += record.quality.face
    good += goodFingers(record.quality)
    for (const finger of record.quality.fingers) nfiq += finger.nfiq
    fingers += record.quality.fingers.length
  }
  const count = records.length || 1
  return {
    key,
    registrations: records.length,
    faceAverage: round(face / count),
    goodFingersAverage: round(good / count),
    nfiqAverage: round(nfiq / (fingers || 1)),
    withinPercent: round((100 * verdicts.ok) / count),
    reenrollPercent: records.length ? round(100 - (100 * verdicts.ok) / count) : 0,
    verdicts,
  }
}

/** The histogram bins: 0–9, 10–19 … 90–100 (100 goes in the last one). */
export const BINS = Array.from({ length: 10 }, (_, index) => (index === 9 ? '90–100' : `${index * 10}–${index * 10 + 9}`))
const binOf = (score: number) => Math.min(9, Math.floor(score / 10))

/** How the scores spread: the share of faces and of fingerprints in each bin, 0 to 100. */
export function histogram(records: QualityRecord[]) {
  const faces = BINS.map(() => 0)
  const fingers = BINS.map(() => 0)
  let fingerCount = 0
  for (const { quality } of records) {
    faces[binOf(quality.face)]++
    for (const { score } of quality.fingers) {
      fingers[binOf(score)]++
      fingerCount++
    }
  }
  return BINS.map((range, index) => ({
    range,
    face: round((100 * faces[index]) / (records.length || 1)),
    fingerprints: round((100 * fingers[index]) / (fingerCount || 1)),
  }))
}

/** How many fingerprints have each NFIQ, 1 to 5. */
export function nfiqCounts(records: QualityRecord[]) {
  const counts = [0, 0, 0, 0, 0]
  for (const { quality } of records) for (const { nfiq } of quality.fingers) counts[nfiq - 1]++
  return counts
}
