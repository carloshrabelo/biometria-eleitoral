import type { FingerMatchRecord } from '../data/fingerMatches'
import { FINGERS, type Finger, MATCH_THRESHOLD, matchedFingers } from '../domain/biometrics'
import type { FailureKind } from '../domain/cases'

/** The failure kinds, from the least serious: the order of the chart series and the table columns. */
export const FAILURE_ORDER: readonly FailureKind[] = ['system', 'reenrollment', 'fraud']

/** A registration is "strong" from this many matched fingers on (the share in the totals). */
export const STRONG_MATCH = 6

export type MatchFilters = {
  region: string
  state: string
  /** None chosen means every failure. */
  failures: FailureKind[]
  kind: '' | FingerMatchRecord['kind']
}

export const NO_FILTERS: MatchFilters = { region: '', state: '', failures: [], kind: '' }

/** The records that pass the filters. */
export function filterMatches(records: readonly FingerMatchRecord[], filters: MatchFilters): FingerMatchRecord[] {
  return records.filter(
    (record) =>
      (!filters.region || record.regionId === filters.region) &&
      (!filters.state || record.stateId === filters.state) &&
      (!filters.failures.length || filters.failures.includes(record.failure)) &&
      (!filters.kind || record.kind === filters.kind),
  )
}

const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0)

export type MatchTotals = {
  registrations: number
  /** Matched fingers per registration, of 10. */
  matchedAverage: number
  /** Share (0–100) of the registrations with at least STRONG_MATCH matched fingers. */
  strongPercent: number
  faceAverage: number
}

/** The totals of the records. */
export function matchTotals(records: readonly FingerMatchRecord[]): MatchTotals {
  const matched = records.map(({ similarity }) => matchedFingers(similarity))
  return {
    registrations: records.length,
    matchedAverage: average(matched),
    strongPercent: records.length ? (100 * matched.filter((count) => count >= STRONG_MATCH).length) / records.length : 0,
    faceAverage: average(records.map(({ similarity }) => similarity.face)),
  }
}

type ByFailure = Record<FailureKind, number>
const noFailures = (): ByFailure => ({ system: 0, reenrollment: 0, fraud: 0 })

/** One finger: how many registrations matched on it, by failure kind, and the share of all the registrations. */
export type FingerRow = Finger & ByFailure & { total: number; percent: number }

/** Ocorrências por digital: the ten fingers, from the left thumb, each with the registrations that matched on it. */
export function matchesByFinger(records: readonly FingerMatchRecord[]): FingerRow[] {
  const rows = FINGERS.map((finger): FingerRow => ({ ...finger, ...noFailures(), total: 0, percent: 0 }))
  for (const record of records) {
    record.similarity.fingers.forEach(({ hand, finger, score }) => {
      if (score < MATCH_THRESHOLD) return
      const row = rows.find((candidate) => candidate.hand === hand && candidate.finger === finger)
      if (!row) return
      row[record.failure]++
      row.total++
    })
  }
  for (const row of rows) row.percent = records.length ? (100 * row.total) / records.length : 0
  return rows
}

/** How many registrations matched exactly `matched` fingers, by failure kind. */
export type CountRow = ByFailure & { matched: number; total: number }

/** Total de digitais: for 0 to 10 matched fingers, how many registrations, by failure kind. */
export function matchedDistribution(records: readonly FingerMatchRecord[]): CountRow[] {
  const rows = Array.from({ length: FINGERS.length + 1 }, (_, matched): CountRow => ({ matched, ...noFailures(), total: 0 }))
  for (const record of records) {
    const row = rows[matchedFingers(record.similarity)]
    row[record.failure]++
    row.total++
  }
  return rows
}
