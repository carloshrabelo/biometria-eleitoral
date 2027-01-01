import { describe, expect, it } from 'vitest'
import type { FingerMatchRecord } from '../data/fingerMatches'
import { FINGERS } from '../domain/biometrics'
import type { FailureKind } from '../domain/cases'
import { filterMatches, matchedDistribution, matchesByFinger, matchTotals, NO_FILTERS } from './aggregate'

/** A record whose first `matched` fingers score 90 and the rest 30. */
const record = (
  id: string,
  failure: FailureKind,
  matched: number,
  face: number,
  extra: Partial<FingerMatchRecord> = {},
): FingerMatchRecord => ({
  id,
  caseId: id,
  kind: 'duplicate',
  failure,
  stateId: '11',
  stateAbbr: 'RO',
  regionId: '1',
  similarity: { face, fingers: FINGERS.map((finger, index) => ({ ...finger, score: index < matched ? 90 : 30 })) },
  ...extra,
})

const records = [
  record('a', 'system', 10, 100),
  record('b', 'reenrollment', 7, 90, { kind: 'plurality', stateId: '35', regionId: '3' }),
  record('c', 'fraud', 4, 30),
  record('d', 'fraud', 0, 20),
]

describe('finger matches', () => {
  it('filters by region, state, failure and kind', () => {
    expect(filterMatches(records, NO_FILTERS)).toHaveLength(4)
    expect(filterMatches(records, { ...NO_FILTERS, region: '3' }).map(({ id }) => id)).toEqual(['b'])
    expect(filterMatches(records, { ...NO_FILTERS, state: '11' }).map(({ id }) => id)).toEqual(['a', 'c', 'd'])
    expect(filterMatches(records, { ...NO_FILTERS, failures: ['fraud'] }).map(({ id }) => id)).toEqual(['c', 'd'])
    expect(filterMatches(records, { ...NO_FILTERS, kind: 'plurality' }).map(({ id }) => id)).toEqual(['b'])
  })

  it('sums up the registrations', () => {
    expect(matchTotals(records)).toEqual({ registrations: 4, matchedAverage: 5.25, strongPercent: 50, faceAverage: 60 })
    expect(matchTotals([])).toEqual({ registrations: 0, matchedAverage: 0, strongPercent: 0, faceAverage: 0 })
  })

  it('counts the matches of each finger by failure', () => {
    const rows = matchesByFinger(records)
    expect(rows).toHaveLength(10)
    expect(rows[0]).toMatchObject({ hand: 'left', finger: 'thumb', system: 1, reenrollment: 1, fraud: 1, total: 3, percent: 75 })
    expect(rows[6]).toMatchObject({ hand: 'right', finger: 'index', system: 1, reenrollment: 1, fraud: 0, total: 2 })
    expect(rows[9]).toMatchObject({ hand: 'right', finger: 'little', system: 1, reenrollment: 0, fraud: 0, total: 1, percent: 25 })
  })

  it('spreads the registrations by matched fingers, 0 to 10', () => {
    const rows = matchedDistribution(records)
    expect(rows.map(({ matched }) => matched)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(rows.map(({ total }) => total)).toEqual([1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1])
    expect(rows[0].fraud).toBe(1)
    expect(rows[10].system).toBe(1)
  })
})
