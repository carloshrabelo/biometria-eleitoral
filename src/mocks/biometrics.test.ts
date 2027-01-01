import { describe, expect, it } from 'vitest'
import { COLLECTION_YEARS, collectionDate } from './biometrics'

describe('collectionDate', () => {
  const ids = Array.from({ length: 2000 }, (_, index) => `case-${index}-1`)
  const year = (date: string) => Number(date.slice(0, 4))
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

  it('is a valid date within the collection years, the same on every call', () => {
    for (const id of ids.slice(0, 200)) {
      const date = collectionDate(id, true)
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(date))).toBe(false)
      expect(year(date)).toBeGreaterThanOrEqual(COLLECTION_YEARS.first)
      expect(year(date)).toBeLessThanOrEqual(COLLECTION_YEARS.last)
      expect(collectionDate(id, true)).toBe(date)
    }
  })

  it('puts the collections to re-enroll in older years, on average', () => {
    const good = mean(ids.map((id) => year(collectionDate(id, true))))
    const poor = mean(ids.map((id) => year(collectionDate(id, false))))
    expect(good - poor).toBeGreaterThan(3)
  })
})
