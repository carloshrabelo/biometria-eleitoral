import { describe, expect, it } from 'vitest'
import type { LevelReport, ReportRow } from '../data/schema'
import { classifyMunicipalOccurrences, keepKinds, occurrenceItems, topPluralities, topRadius, zoneSlices } from './duplicates'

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

  it('heat: the kinds without their swatch', () => {
    const kinds = occurrenceItems('heat', levelReport, false, municipalityOf).filter(({ kind }) => kind)
    expect(kinds.map(({ color }) => color)).toEqual(['', ''])
  })

  it('areas: the classes of the areas below or, in a state, of the municipalities, then the kinds', () => {
    const kinds = (items: ReturnType<typeof occurrenceItems>) => items.filter(({ kind }) => kind).length
    const upper = occurrenceItems('shape', levelReport, false, municipalityOf)
    expect(upper.length - kinds(upper)).toBeGreaterThan(1)
    // No zone has a municipality: no classes, only the kinds.
    expect(occurrenceItems('shape', levelReport, true, () => undefined).map(({ kind }) => kind)).toEqual(['duplicates', 'pluralities'])
  })
})

describe('occurrence kinds', () => {
  // 3 duplicates (6 registrations) and 2 pluralities (7 registrations).
  const measures = { occurrences: 5, duplicates: 3, pluralities: 2, registrations: 13 }

  it('keeps only the chosen kinds, with their registrations', () => {
    expect(keepKinds(measures, { duplicates: true, pluralities: true })).toEqual(measures)
    expect(keepKinds(measures, { duplicates: true, pluralities: false })).toEqual({
      occurrences: 3,
      duplicates: 3,
      pluralities: 0,
      registrations: 6,
    })
    expect(keepKinds(measures, { duplicates: false, pluralities: true })).toEqual({
      occurrences: 2,
      duplicates: 0,
      pluralities: 2,
      registrations: 7,
    })
  })

  it('the pie shows only the chosen kinds; the legend marks the hidden one', () => {
    expect(zoneSlices(measures, { duplicates: false, pluralities: true }).map(({ value }) => value)).toEqual([2])
    const level = report([{ ...row('a', 0), duplicates: measures }])
    level.total = { ...level.total, duplicates: measures }
    const items = (kinds: { duplicates: boolean; pluralities: boolean }) =>
      occurrenceItems('points', level, true, () => undefined, kinds).map(({ label, hidden }) => `${label}${hidden ? ' -' : ''}`)
    // A hidden kind keeps its item (with the eye to show it again).
    expect(items({ duplicates: true, pluralities: false })).toEqual(['Duplicidades (3)', 'Pluralidades (2) -'])
    expect(items({ duplicates: true, pluralities: true })).toEqual(['Duplicidades (3)', 'Pluralidades (2)'])
  })

  it('ranks the zones with the most pluralities, ties by duplicates, none without pluralities', () => {
    const zones = [
      { id: 'a', pluralities: 1, duplicates: 9 },
      { id: 'b', pluralities: 4, duplicates: 0 },
      { id: 'c', pluralities: 0, duplicates: 50 },
      { id: 'd', pluralities: 4, duplicates: 2 },
    ]
    expect(topPluralities(zones).map(({ zone, rank }) => `${rank}:${zone.id}`)).toEqual(['1:d', '2:b', '3:a'])
    expect(topPluralities(zones, 1)).toHaveLength(1)
  })

  it('the first mark is the largest, the tenth the smallest', () => {
    const radii = Array.from({ length: 10 }, (_, index) => topRadius(index + 1))
    expect(radii[0]).toBe(22)
    expect(radii[9]).toBe(9)
    expect(radii.every((radius, index) => index === 0 || radius < radii[index - 1])).toBe(true)
  })
})
