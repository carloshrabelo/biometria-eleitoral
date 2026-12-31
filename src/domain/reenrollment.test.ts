import { describe, expect, it } from 'vitest'
import { classify, nsdpItem, buildNsdp, naturalBreaks, totalsFromGroups } from './reenrollment'

const groups = { faceOnly: 300, fingerprintOnly: 500, both: 200, none: 9_000 }

describe('nsdpItem', () => {
  it('builds the indicators from the four groups', () => {
    expect(nsdpItem('faceOrFingerprint', 'GO', groups)).toEqual({ key: 'GO', reenroll: 1_000, keep: 9_000, total: 10_000, percent: 10 })
    expect(nsdpItem('faceAndFingerprint', 'GO', groups).reenroll).toBe(200)
    expect(nsdpItem('face', 'GO', groups).reenroll).toBe(500)
    expect(nsdpItem('fingerprint', 'GO', groups).reenroll).toBe(700)
  })

  it('rounds the percentage to two decimal places', () => {
    expect(nsdpItem('faceAndFingerprint', 'X', { faceOnly: 0, fingerprintOnly: 0, both: 1, none: 2 }).percent).toBe(33.33)
  })
})

describe('buildNsdp', () => {
  it('has the four indicators with one item per area', () => {
    const nsdp = buildNsdp([
      { key: 'a', groups },
      { key: 'b', groups },
    ])
    expect(Object.keys(nsdp)).toEqual(['faceOrFingerprint', 'faceAndFingerprint', 'face', 'fingerprint'])
    expect(nsdp.face.map(({ key }) => key)).toEqual(['a', 'b'])
  })
})

describe('totalsFromGroups', () => {
  it('below the thresholds is Face ou Digital and adds up with above', () => {
    const totals = totalsFromGroups(groups)
    expect(totals).toEqual({
      totalVoters: 10_000,
      aboveThresholds: 9_000,
      belowThresholds: 1_000,
      faceAndFingerprint: 200,
      fingerprint: 700,
      face: 500,
    })
  })
})

describe('naturalBreaks', () => {
  it('separates the groups of values', () => {
    expect(naturalBreaks([1, 2, 3, 10, 11, 12, 30, 31], 3)).toEqual([1, 3, 12, 31])
  })

  it('does not create more classes than distinct values', () => {
    expect(naturalBreaks([5, 5, 5], 3)).toEqual([5, 5])
    expect(naturalBreaks([], 3)).toEqual([])
  })
})

describe('classify', () => {
  const item = (key: string, percent: number, reenroll = 10) => ({
    key,
    reenroll,
    keep: 90,
    total: 100,
    percent,
  })

  it('uses one class fewer than the areas up to five, the darkest for the highest percentage', () => {
    const { items, classOf } = classify([item('a', 2), item('b', 5), item('c', 9), item('d', 9.5)])
    expect(items).toHaveLength(3)
    expect(items[0].color).toBe('#b71c1c')
    // Like geostats: the range goes from the limit of the class below to the highest value of the class.
    expect(items[0].label).toBe('5,00% – 9,50%')
    expect(classOf.get('d')).toBe(0)
    expect(classOf.get('a')).toBe(2)
    expect(items[0].registrations).toBe(20)
  })

  it('stops at five classes', () => {
    const many = Array.from({ length: 12 }, (_, i) => item(String(i), i * i))
    expect(classify(many).items).toHaveLength(5)
  })
})
