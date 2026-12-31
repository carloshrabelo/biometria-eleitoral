import { describe, expect, it } from 'vitest'
import { collectionQuality, similarity } from '../mocks/biometrics'
import { type CollectionQuality, FINGERS, goodFingers, matchedFingers, nfiqOf, qualityVerdict, similarityScore } from './biometrics'

const quality = (face: number, good: number): CollectionQuality => ({
  face,
  fingers: FINGERS.map((finger, index) => ({ ...finger, score: index < good ? 90 : 50, nfiq: nfiqOf(index < good ? 90 : 50) })),
})

describe('collection quality', () => {
  it('NFIQ goes from 1 (best) to 5 (worst)', () => {
    expect([95, 85, 84, 70, 55, 40, 39].map(nfiqOf)).toEqual([1, 1, 2, 2, 3, 4, 5])
  })

  it('asks to re-enroll the face, the fingerprints or both', () => {
    expect(qualityVerdict(quality(95, 8))).toBe('ok')
    expect(qualityVerdict(quality(70, 8))).toBe('face')
    expect(qualityVerdict(quality(95, 5))).toBe('fingerprints')
    expect(qualityVerdict(quality(70, 5))).toBe('both')
    expect(goodFingers(quality(95, 6))).toBe(6)
  })

  it('mocks ten fingers, the same on every visit, most within the parameters', () => {
    expect(collectionQuality('g1-1')).toEqual(collectionQuality('g1-1'))
    expect(collectionQuality('g1-1').fingers).toHaveLength(10)
    const verdicts = Array.from({ length: 500 }, (_, index) => qualityVerdict(collectionQuality(`g${index}-1`)))
    const ok = verdicts.filter((verdict) => verdict === 'ok').length
    expect(ok).toBeGreaterThan(250)
    expect(ok).toBeLessThan(500)
  })
})

describe('similarity to the reference', () => {
  const average = (pick: (id: string) => number) =>
    Array.from({ length: 300 }, (_, index) => pick(`g${index}-2`)).reduce((sum, value) => sum + value, 0) / 300

  it('a system copy matches all fingers, a sign of fraud matches the fingers but not the face', () => {
    expect(matchedFingers(similarity('g1-2', 'system'))).toBe(10)
    const face = (failure: 'system' | 'reenrollment' | 'fraud') => average((id) => similarity(id, failure).face)
    expect(face('system')).toBeGreaterThan(face('reenrollment'))
    expect(face('reenrollment')).toBeGreaterThan(face('fraud'))
    expect(average((id) => matchedFingers(similarity(id, 'fraud')))).toBeGreaterThan(5)
  })

  it('the overall score is the average of the matched fingers', () => {
    const measured = { face: 50, fingers: FINGERS.map((finger, index) => ({ ...finger, score: index < 2 ? [80, 90][index] : 10 })) }
    expect(matchedFingers(measured)).toBe(2)
    expect(similarityScore(measured)).toBe(85)
    expect(similarityScore({ face: 50, fingers: [] })).toBe(0)
  })
})
