import { describe, expect, it } from 'vitest'
import type { LevelReport, ReportRow } from '../data/schema'
import { classifyMunicipalOccurrences, occurrenceItems } from './duplicates'

const row = (id: string, occurrences: number): ReportRow => ({
  id,
  name: id,
  reenrollment: { faceOnly: 0, fingerprintOnly: 0, both: 0, none: 0 },
  duplicates: { occurrences, duplicates: occurrences, pluralities: 0, registrations: occurrences * 2 },
})

const report = (rows: ReportRow[]): LevelReport =>
  ({
    id: '52',
    total: row(
      '52',
      rows.reduce((sum, { duplicates }) => sum + duplicates.occurrences, 0),
    ),
    rows,
  }) as LevelReport

describe('classifyMunicipalOccurrences', () => {
  it('sums the zones of each municipality before classifying', () => {
    const municipality: Record<string, string> = { 'z-1': 'a', 'z-2': 'a', 'z-3': 'b', 'z-4': 'c', 'z-5': 'd' }
    const rows = [row('z-1', 40), row('z-2', 50), row('z-3', 2), row('z-4', 20), row('z-5', 1)]
    const { classOf, items } = classifyMunicipalOccurrences(rows, (id) => municipality[id])
    expect([...classOf.keys()].sort()).toEqual(['a', 'b', 'c', 'd'])
    // a (40 + 50) in the red class, the most occurrences; b and d (2 and 1) together in another.
    expect(items[classOf.get('a')!].color).toBe('#D90000')
    expect(classOf.get('c')).not.toBe(classOf.get('a'))
    expect(classOf.get('b')).toBe(classOf.get('d'))
  })
})

describe('occurrenceItems', () => {
  const levelReport = report([row('z-1', 10), row('z-2', 3), row('z-3', 1), row('z-4', 30)])
  const municipalityOf = (id: string) => id

  it('points: the slices; clustering adds the cluster; heat: the scale', () => {
    expect(occurrenceItems('points', levelReport, true, municipalityOf).map(({ label }) => label)).toEqual([
      'Duplicidades (44)',
      'Pluralidades (0)',
    ])
    expect(occurrenceItems('cluster', levelReport, true, municipalityOf)).toHaveLength(3)
    expect(occurrenceItems('heat', levelReport, false, municipalityOf)[0].color).toContain('linear-gradient')
  })

  it('areas: the classes of the areas below or, in a state, of the municipalities', () => {
    expect(occurrenceItems('shape', levelReport, false, municipalityOf).length).toBeGreaterThan(1)
    expect(occurrenceItems('shape', levelReport, true, () => undefined)).toEqual([])
  })
})
