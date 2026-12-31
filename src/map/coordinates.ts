import type { Coordinate } from 'ol/coordinate'
import { toLonLat } from 'ol/proj'

/** A map coordinate (EPSG:3857) as "lat, long" in degrees, for the status bar. */
export function formatLatLon(coordinate: Coordinate, digits = 4) {
  const [lon, lat] = toLonLat(coordinate)
  return `${lat.toFixed(digits)}, ${lon.toFixed(digits)}`
}
