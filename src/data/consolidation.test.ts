import { describe, expect, it } from 'vitest'
import { activeFilterCount } from '../domain/filters'
import { filterReport } from './consolidation'
import type { DuplicateGroup, LevelReport, ReportRow } from './schema'

const group = (id: string, n: number): DuplicateGroup => ({ id, kind: n > 2 ? 'plurality' : 'duplicate', registrations: Array(n).fill({}) })
const zone = (id: string, stateId: string, none: number, groups: DuplicateGroup[]) => ({
  id,
  stateId,
  reenrollment: { faceOnly: 1, fingerprintOnly: 0, both: 0, none },
  groups,
})
const row = (id: string): ReportRow => ({
  id,
  name: id,
  reenrollment: { faceOnly: 0, fingerprintOnly: 0, both: 0, none: 0 },
  duplicates: { occurrences: 0, duplicates: 0, pluralities: 0, registrations: 0 },
})

describe('filterReport', () => {
  const zones = [zone('z1', 'A', 9, [group('g1', 2)]), zone('z2', 'A', 19, [group('g2', 3)]), zone('z3', 'B', 4, [])]
  const region: LevelReport = { level: 'region', id: 'R', name: 'R', total: row('R'), rows: [row('A'), row('B')] }

  it('consolidates only the zones that pass, by area, and the total sums the rows', () => {
    const filtered = filterReport(
      region,
      zones,
      (id) => id !== 'z2',
      () => 'R',
    )
    expect(filtered.rows.map((row) => [row.id, row.reenrollment.none, row.duplicates.occurrences])).toEqual([
      ['A', 9, 1],
      ['B', 4, 0],
    ])
    expect(filtered.total.duplicates).toEqual({ occurrences: 1, duplicates: 1, pluralities: 0, registrations: 2 })
    expect(filtered.total.reenrollment.faceOnly).toBe(2)
  })

  it('in Brazil groups the zones by the state region; in a state, one row per zone', () => {
    const country: LevelReport = { level: 'country', id: 'BR', name: 'Brasil', total: row('BR'), rows: [row('N'), row('S')] }
    const byRegion = filterReport(
      country,
      zones,
      () => true,
      (state) => (state === 'A' ? 'N' : 'S'),
    )
    expect(byRegion.rows.map((row) => row.duplicates.pluralities)).toEqual([1, 0])
    const state: LevelReport = { level: 'state', id: 'A', name: 'A', total: row('A'), rows: [row('z1'), row('z2')] }
    expect(
      filterReport(
        state,
        zones,
        (id) => id === 'z1',
        () => 'R',
      ).rows.map((row) => row.reenrollment.none),
    ).toEqual([9, 0])
  })
})

describe('activeFilterCount', () => {
  const defaults = { face: [0, 100] as [number, number], fingerprints: [0, 100] as [number, number], fingerprintCount: 0, failures: [] }
  it('counts the filters away from their initial value', () => {
    expect(activeFilterCount(defaults, defaults)).toBe(0)
    expect(activeFilterCount({ ...defaults, face: [10, 100], fingerprintCount: 3 }, defaults)).toBe(2)
    expect(activeFilterCount({ ...defaults, failures: ['fraud'] }, defaults)).toBe(1)
  })
})
