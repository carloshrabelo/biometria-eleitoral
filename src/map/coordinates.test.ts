import { fromLonLat } from 'ol/proj'
import { describe, expect, it } from 'vitest'
import { formatLatLon } from './coordinates'

describe('formatLatLon', () => {
  it('converts the map coordinate to latitude and longitude', () => {
    expect(formatLatLon(fromLonLat([-49.2648, -16.6869]))).toBe('-16.6869, -49.2648')
  })

  it('accepts the number of decimal places', () => {
    expect(formatLatLon(fromLonLat([-47.9292, -15.7801]), 1)).toBe('-15.8, -47.9')
  })
})
