// Generates public/geo/seats.json from the municipality meshes (public/geo/municipalities): one point inside each
// municipality, to put the offices on the map at any level without downloading the 27 meshes. Runs at the end of
// pnpm sync:geo and on its own: node scripts/generate-seats.ts
// Format: { "<state code>": [["<municipality code>", "<name>", lon, lat], ...] }, coordinates with 4 decimals.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

type Ring = [number, number][]
type Geometry = { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] }
type Mesh = { features: { geometry: Geometry; properties: { id: string; name: string; state: string } }[] }

const insideRing = ([x, y]: [number, number], ring: Ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
const insidePolygon = (point: [number, number], [outer, ...holes]: Ring[]) =>
  insideRing(point, outer) && !holes.some((hole) => insideRing(point, hole))

const area = (ring: Ring) =>
  Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0)) / 2

/** A point inside the largest polygon: the centre of the vertices, if it falls inside; else the closest grid point. */
function interiorPoint(geometry: Geometry): [number, number] {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  const largest = polygons.reduce((a, b) => (area(b[0]) > area(a[0]) ? b : a))
  const outer = largest[0]
  const center: [number, number] = [
    outer.reduce((sum, [x]) => sum + x, 0) / outer.length,
    outer.reduce((sum, [, y]) => sum + y, 0) / outer.length,
  ]
  if (insidePolygon(center, largest)) return center
  const xs = outer.map(([x]) => x)
  const ys = outer.map(([, y]) => y)
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  let best: [number, number] = outer[0]
  let distance = Infinity
  const steps = 40
  for (let i = 1; i < steps; i++) {
    for (let j = 1; j < steps; j++) {
      const point: [number, number] = [minX + ((maxX - minX) * i) / steps, minY + ((maxY - minY) * j) / steps]
      const d = (point[0] - center[0]) ** 2 + (point[1] - center[1]) ** 2
      if (d < distance && insidePolygon(point, largest)) {
        best = point
        distance = d
      }
    }
  }
  return best
}

export function generateSeats() {
  const dir = resolve(import.meta.dirname, '..', 'public', 'geo', 'municipalities')
  const seats: Record<string, [string, string, number, number][]> = {}
  let total = 0
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.geo.json'))) {
    const mesh = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Mesh
    for (const { geometry, properties } of mesh.features) {
      const [lon, lat] = interiorPoint(geometry).map((value) => Math.round(value * 10_000) / 10_000)
      ;(seats[properties.state] ??= []).push([properties.id, properties.name, lon, lat])
      total += 1
    }
  }
  writeFileSync(resolve(dir, '..', 'seats.json'), `${JSON.stringify(seats)}\n`)
  console.log(`seats.json: ${total} municipalities`)
}

if (import.meta.main) generateSeats()
