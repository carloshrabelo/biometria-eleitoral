import { goodFingers, QUALITY_VERDICTS, type QualityVerdict } from '../domain/biometrics'
import type { QualityRecord } from '../data/qualityRecords'

/** The quality of the collections of an area (a region, a state or a zone). */
export type AreaQuality = {
  key: string
  label: string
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

const AREA: Record<AreaLevel, (record: QualityRecord) => [key: string, label: string]> = {
  region: (record) => [record.regionId, record.regionName],
  state: (record) => [record.stateId, record.stateAbbr],
  zone: (record) => [record.zoneId, `${record.zoneLabel}/${record.stateAbbr}`],
}

const round = (value: number) => Math.round(value * 10) / 10
const emptyVerdicts = () =>
  Object.fromEntries(Object.keys(QUALITY_VERDICTS).map((verdict) => [verdict, 0])) as Record<QualityVerdict, number>

/** The registrations grouped by area, the worst first (the largest share to re-enroll). */
export function qualityByArea(records: QualityRecord[], level: AreaLevel): AreaQuality[] {
  const areas = new Map<string, { label: string; records: QualityRecord[] }>()
  for (const record of records) {
    const [key, label] = AREA[level](record)
    const area = areas.get(key) ?? areas.set(key, { label, records: [] }).get(key)!
    area.records.push(record)
  }
  return [...areas]
    .map(([key, { label, records: group }]) => summarize(key, label, group))
    .sort((a, b) => b.reenrollPercent - a.reenrollPercent || b.registrations - a.registrations)
}

/** The totals of a set of registrations. */
export function summarize(key: string, label: string, records: QualityRecord[]): AreaQuality {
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
    label,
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
