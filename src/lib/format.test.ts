import { describe, expect, it } from 'vitest'
import { formatNumber, formatVoterId, maskVoterId } from './format'

describe('formatNumber', () => {
  it('separates thousands with a dot', () => {
    expect(formatNumber(1_376_180)).toBe('1.376.180')
    expect(formatNumber(25)).toBe('25')
  })
})

describe('formatVoterId', () => {
  it('applies the 0000 0000 0000 mask', () => {
    expect(formatVoterId('000000011007')).toBe('0000 0001 1007')
    expect(formatVoterId('0000 0001 1007')).toBe('0000 0001 1007')
    expect(formatVoterId('11007')).toBe('0000 0001 1007')
  })
})

describe('maskVoterId', () => {
  it('hides the last 4 digits', () => {
    expect(maskVoterId('000000011007')).toBe('0000 0001 ••••')
  })
})
