import { describe, expect, it } from 'vitest'
import { FINGERS, nfiqOf, qualityVerdict } from '../domain/biometrics'
import type { QualityRecord } from '../data/qualityRecords'
import { areaName, histogram, nfiqCounts, qualityByArea } from './aggregate'
import { qualityFilter } from './qualityFilter'

const record = (id: string, stateId: string, face: number, finger: number): QualityRecord => {
  const quality = { face, fingers: FINGERS.map((f) => ({ ...f, score: finger, nfiq: nfiqOf(finger) })) }
  return {
    id,
    caseId: id,
    position: 0,
    name: 'Fulano',
    voterId: '000000000000',
    birthDate: '1980-01-01',
    status: 'REGULAR',
    sameName: false,
    zoneId: `z${stateId}`,
    zoneNumber: 1,
    municipality: 'Cidade',
    stateId,
    stateAbbr: `U${stateId}`,
    regionId: '1',
    regionName: 'Norte',
    quality,
    verdict: qualityVerdict(quality),
    collectedAt: '2020-01-01',
  }
}

describe('quality by area', () => {
  const records = [record('a', '11', 95, 90), record('b', '11', 50, 90), record('c', '12', 95, 90)]

  it('groups by area, the largest share to re-enroll first', () => {
    const states = qualityByArea(records, 'state')
    expect(states.map((area) => [areaName(area), area.registrations, area.reenrollPercent])).toEqual([
      ['U11', 2, 50],
      ['U12', 1, 0],
    ])
    expect(states[0].faceAverage).toBe(72.5)
    expect(states[0].verdicts.face).toBe(1)
    const regions = qualityByArea(records, 'region')
    expect(regions.map(areaName)).toEqual(['Norte'])
    expect(qualityByArea(records, 'zone').map(areaName)).toEqual(['1ª Zona · Cidade/U11', '1ª Zona · Cidade/U12'])
  })

  it('spreads the scores in bins of ten, as shares', () => {
    const bins = histogram(records)
    expect(bins).toHaveLength(10)
    expect(bins[9]).toEqual({ range: '90–100', face: 66.7, fingerprints: 100 })
    expect(bins[5].face).toBe(33.3)
    expect(nfiqCounts(records)).toEqual([30, 0, 0, 0, 0])
  })
})

describe('quality filter', () => {
  it('leaves a perfect picture as it is and degrades a poor one', () => {
    expect(qualityFilter(100)).toBe('blur(0px) saturate(100%) opacity(100%)')
    expect(qualityFilter(0)).toBe('blur(4px) saturate(10%) opacity(35%)')
    expect(qualityFilter(50)).toBe('blur(2px) saturate(55%) opacity(68%)')
  })
})
