import { describe, expect, it } from 'vitest'
import type { QualityRecord } from '../../data/qualityRecords'
import { FINGERS, nfiqOf } from '../../domain/biometrics'
import { parseQuery, searchRegistrations, worstCollections } from './search'

const record = (id: string, name: string, voterId: string, face = 95, finger = 90): QualityRecord =>
  ({
    id,
    name,
    voterId,
    quality: { face, fingers: FINGERS.map((f) => ({ ...f, score: finger, nfiq: nfiqOf(finger) })) },
  }) as QualityRecord

const records = [
  record('a-0', 'Maria José da Silva', '123456780101'),
  record('b-0', 'José Pereira', '987654320202', 50, 40),
  record('c-0', 'Ana Josefa Lima', '111122223333', 80, 90),
]

describe('parseQuery', () => {
  it('reads digits with dots or spaces as a voter ID', () => {
    expect(parseQuery('1234.5678 01')).toEqual({ kind: 'voterId', digits: '1234567801' })
  })
  it('needs three characters', () => {
    expect(parseQuery('12')).toBeUndefined()
    expect(parseQuery(' jo ')).toBeUndefined()
    expect(parseQuery('jos')).toEqual({ kind: 'name', text: 'jos' })
  })
})

describe('searchRegistrations', () => {
  it('finds names without case or accents, the ones starting with the query first', () => {
    expect(searchRegistrations(records, 'jose pe')!.results.map(({ id }) => id)).toEqual(['b-0'])
    expect(searchRegistrations(records, 'JOSE')!.results.map(({ id }) => id)).toEqual(['b-0', 'c-0', 'a-0'])
  })
  it('finds a part of the voter ID, with or without separators', () => {
    expect(searchRegistrations(records, '5678.01')!.results.map(({ id }) => id)).toEqual(['a-0'])
    expect(searchRegistrations(records, '2222 3333')!.results.map(({ id }) => id)).toEqual(['c-0'])
  })
  it('keeps the count of all while limiting the list', () => {
    const found = searchRegistrations(records, 'jos', 1)!
    expect(found).toMatchObject({ total: 3 })
    expect(found.results).toHaveLength(1)
  })
  it('returns nothing for a short query', () => {
    expect(searchRegistrations(records, 'ma')).toBeUndefined()
  })
})

describe('worstCollections', () => {
  it('puts the furthest below the thresholds first', () => {
    expect(worstCollections(records, 2).map(({ id }) => id)).toEqual(['b-0', 'c-0'])
  })
})
