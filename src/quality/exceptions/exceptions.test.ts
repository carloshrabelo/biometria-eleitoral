import { describe, expect, it } from 'vitest'
import type { ZoneQuality } from '../../api/backend'
import type { Office } from '../../map/drillDown'
import { exceptionZones, reenrollCount } from './exceptions'

const zone = (
  id: string,
  stateId: string,
  regionId: string,
  faceOnly: number,
  fingerprintOnly: number,
  both: number,
  none: number,
): ZoneQuality => ({
  office: { kind: 'office', id, name: id, number: 1, municipality: 'Cidade', municipalityId: '1', stateId } as Office,
  stateAbbr: `U${stateId}`,
  regionId,
  reenrollment: { faceOnly, fingerprintOnly, both, none },
})

const zones = [
  zone('a', '11', '1', 10, 50, 10, 30), // any 70%, face 20%, fingerprint 60%, both 10%
  zone('b', '11', '1', 30, 10, 20, 40), // any 60%, face 50%, fingerprint 30%, both 20%
  zone('c', '52', '5', 5, 80, 5, 10), // any 90%, face 10%, fingerprint 85%, both 5%
  zone('d', '52', '5', 0, 0, 0, 0), // no voters: left out
]
const all = { region: '', state: '' }

describe('exception zones', () => {
  it('counts the groups of each indicator', () => {
    const groups = zones[0].reenrollment
    expect(reenrollCount('faceOrFingerprint', groups)).toBe(70)
    expect(reenrollCount('face', groups)).toBe(20)
    expect(reenrollCount('fingerprint', groups)).toBe(60)
    expect(reenrollCount('faceAndFingerprint', groups)).toBe(10)
  })

  it('keeps the zones past the limit, the largest share first', () => {
    const result = exceptionZones(zones, { indicator: 'faceOrFingerprint', limit: 65, ...all })
    expect(result.zones.map(({ zone, share, excess }) => [zone.office.id, share, excess])).toEqual([
      ['c', 90, 25],
      ['a', 70, 5],
    ])
    expect(result.considered).toBe(3)
    expect(result.reenroll).toBe(160)
    expect(result.reenrollAll).toBe(220)
    expect(result.shareOfAll).toBeCloseTo((160 / 220) * 100)
    expect(result.highestShare).toBe(90)
  })

  it('a zone exactly at the limit does not pass', () => {
    expect(exceptionZones(zones, { indicator: 'faceOrFingerprint', limit: 70, ...all }).zones.map(({ zone }) => zone.office.id)).toEqual([
      'c',
    ])
  })

  it('follows the indicator', () => {
    expect(exceptionZones(zones, { indicator: 'face', limit: 15, ...all }).zones.map(({ zone }) => zone.office.id)).toEqual(['b', 'a'])
  })

  it('applies the region and the state', () => {
    expect(exceptionZones(zones, { indicator: 'faceOrFingerprint', limit: 50, region: '1', state: '' }).zones).toHaveLength(2)
    const inState = exceptionZones(zones, { indicator: 'faceOrFingerprint', limit: 50, region: '', state: '52' })
    expect(inState.zones.map(({ zone }) => zone.office.id)).toEqual(['c'])
    expect(inState.considered).toBe(1)
  })

  it('nothing past the limit: an empty list, with the highest share', () => {
    const result = exceptionZones(zones, { indicator: 'faceAndFingerprint', limit: 30, ...all })
    expect(result.zones).toEqual([])
    expect(result.reenroll).toBe(0)
    expect(result.shareOfAll).toBe(0)
    expect(result.highestShare).toBe(20)
  })
})
