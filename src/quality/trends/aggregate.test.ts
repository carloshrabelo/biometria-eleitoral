import { describe, expect, it } from 'vitest'
import { FINGERS, nfiqOf, qualityVerdict } from '../../domain/biometrics'
import type { QualityRecord } from '../../data/qualityRecords'
import { qualityByArea, summarize } from '../aggregate'
import { pickedAreas, qualityByYear, readTrend, reenrollByRegionYear, versusAverage } from './aggregate'

const record = (id: string, regionId: string, collectedAt: string, face: number): QualityRecord => {
  const quality = { face, fingers: FINGERS.map((f) => ({ ...f, score: 90, nfiq: nfiqOf(90) })) }
  return {
    id,
    caseId: id,
    position: 0,
    name: 'Fulano',
    voterId: '000000000000',
    birthDate: '1980-01-01',
    status: 'REGULAR',
    sameName: false,
    zoneId: `z${regionId}`,
    zoneNumber: 1,
    municipality: 'Cidade',
    stateId: `1${regionId}`,
    stateAbbr: `U${regionId}`,
    regionId,
    regionName: `Região ${regionId}`,
    quality,
    verdict: qualityVerdict(quality),
    collectedAt,
  }
}

// Face 95 is within the parameters, 40 is to re-enroll.
const records = [
  record('a', '1', '2010-03-01', 40),
  record('b', '2', '2010-07-01', 95),
  record('c', '1', '2018-01-01', 95),
  record('d', '2', '2018-05-01', 95),
  record('e', '1', '2014-01-01', 40),
]

describe('quality by year', () => {
  it('groups by collection year, the oldest first', () => {
    expect(qualityByYear(records).map(({ year, registrations, withinPercent }) => [year, registrations, withinPercent])).toEqual([
      [2010, 2, 50],
      [2014, 1, 0],
      [2018, 2, 100],
    ])
  })

  it('gives each region its share to re-enroll per year', () => {
    const { regions, rows } = reenrollByRegionYear(records)
    expect(regions.map(({ regionId }) => regionId)).toEqual(['1', '2'])
    expect(rows).toEqual([
      { year: '2010', 1: 100, 2: 0 },
      { year: '2014', 1: 100 },
      { year: '2018', 1: 0, 2: 0 },
    ])
  })

  it('reads the best and worst year and the change', () => {
    const reading = readTrend(qualityByYear(records))!
    expect([reading.best.year, reading.worst.year, reading.first.year, reading.last.year, reading.withinChange]).toEqual([
      2018, 2014, 2010, 2018, 50,
    ])
    expect(readTrend(qualityByYear(records.slice(0, 2)))).toBeUndefined()
  })
})

describe('side-by-side comparison', () => {
  const areas = qualityByArea(records, 'region')

  it('picks the worst and the best area by default, and keeps the chosen ones present', () => {
    expect(pickedAreas(areas, undefined).map(({ key }) => key)).toEqual(['1', '2'])
    expect(pickedAreas(areas, ['2', 'gone']).map(({ key }) => key)).toEqual(['2'])
    expect(pickedAreas(areas, []).length).toBe(0)
  })

  it('compares with the average, NFIQ the lower the better', () => {
    const average = summarize('all', records)
    const worst = areas[0]
    expect(versusAverage(worst, average, 'withinPercent')).toEqual({ difference: -26.7, verdict: 'worse' })
    expect(versusAverage({ ...worst, nfiqAverage: 1 }, { ...average, nfiqAverage: 2 }, 'nfiqAverage')).toEqual({
      difference: -1,
      verdict: 'better',
    })
    expect(versusAverage(worst, worst, 'faceAverage').verdict).toBe('same')
  })
})
