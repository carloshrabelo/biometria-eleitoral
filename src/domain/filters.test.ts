import { describe, expect, it } from 'vitest'
import { layerAtLevel, passesFilters } from './filters'

const filters = { face: [50, 90] as [number, number], fingerprints: [40, 80] as [number, number], fingerprintCount: 3 }

describe('passesFilters', () => {
  it('accepts what is within the ranges and has enough fingerprints', () => {
    expect(passesFilters({ faceAverage: 70, fingerprintAverage: 60, fingerprintsAbove: 3 }, filters)).toBe(true)
    expect(passesFilters({ faceAverage: 50, fingerprintAverage: 80, fingerprintsAbove: 10 }, filters)).toBe(true)
  })

  it('rejects what is outside any range or has too few fingerprints', () => {
    expect(passesFilters({ faceAverage: 95, fingerprintAverage: 60, fingerprintsAbove: 5 }, filters)).toBe(false)
    expect(passesFilters({ faceAverage: 70, fingerprintAverage: 30, fingerprintsAbove: 5 }, filters)).toBe(false)
    expect(passesFilters({ faceAverage: 70, fingerprintAverage: 60, fingerprintsAbove: 2 }, filters)).toBe(false)
  })
})

describe('layerAtLevel', () => {
  it('Face ou Digital only at the lower level; the others, the offices included, at every level', () => {
    expect(layerAtLevel('offices', false)).toBe(true)
    expect(layerAtLevel('face-or-fingerprint', false)).toBe(false)
    expect(layerAtLevel('duplicates', false)).toBe(true)
    expect(layerAtLevel('face-or-fingerprint', true)).toBe(true)
  })
})
