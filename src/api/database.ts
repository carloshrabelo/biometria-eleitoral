import type { Office, Level } from '../map/drillDown'
import type { LevelReport, ZoneData } from '../data/schema'

// The simulated backend's "database": the static files in public/data (ready-made, fictitious data), downloaded once.
// Only the backend (./backend.ts) reads from here; the UI asks for the data through the hooks (./hooks.ts), as it
// would ask an API.

/** public/geo/seats.json: per state (IBGE code), each municipality with a point inside it (lon, lat). */
type Seats = Record<string, [id: string, nome: string, lon: number, lat: number][]>

/** An office (electoral zone) and where its pin goes (lon, lat). */
export type MapOffice = { office: Office; coordinate: [number, number] }

/** The zones of `zones.json`, built once: the offices, each zone's raw data and the municipality names. */
export type Offices = {
  /** In zone number order, per state. */
  all: MapOffice[]
  /** Each zone's raw data (the re-enrollment and the occurrence groups), by code. */
  zones: Map<string, ZoneData>
  municipalityName: (id: string) => string
}

const download = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return (await response.json()) as T
}

/** Downloads once per key; if it fails, the next attempt downloads again. */
function cached<T>(load: (key: string) => Promise<T>) {
  const promises = new Map<string, Promise<T>>()
  return (key: string) => {
    let promise = promises.get(key)
    if (!promise) {
      promise = load(key)
      promise.catch(() => promises.delete(key))
      promises.set(key, promise)
    }
    return promise
  }
}

const loadOfficeData = cached(async (): Promise<Offices> => {
  const [data, seats] = await Promise.all([download<ZoneData[]>('data/zones.json'), download<Seats>('geo/seats.json')])
  const names = new Map(Object.values(seats).flatMap((list) => list.map(([id, name]) => [id, name] as const)))
  const municipalityName = (id: string) => names.get(id) ?? id
  const all = data.map((zone) => ({
    office: {
      kind: 'office',
      id: zone.id,
      name: `${zone.number}ª Zona Eleitoral (${municipalityName(zone.municipalityId)})`,
      number: zone.number,
      municipality: municipalityName(zone.municipalityId),
      municipalityId: zone.municipalityId,
      stateId: zone.stateId,
      faceAverage: zone.faceAverage,
      fingerprintAverage: zone.fingerprintAverage,
      fingerprintsAbove: zone.fingerprintsAboveThreshold,
      duplicates: zone.groups.filter((group) => group.kind === 'duplicate').length,
      pluralities: zone.groups.filter((group) => group.kind === 'plurality').length,
    } satisfies Office,
    coordinate: [zone.lon, zone.lat] as [number, number],
  }))
  return { all, zones: new Map(data.map((zone) => [zone.id, zone])), municipalityName }
})

/** The offices and the zones, from `zones.json`. */
export const loadOffices = () => loadOfficeData('zones')

/** The path of the level's consolidated report: the country, the region or the state. */
export const reportPath = (level: Level) =>
  level.kind === 'country'
    ? 'data/levels/country.json'
    : level.kind === 'region'
      ? `data/levels/regions/${level.region.id}.json`
      : `data/levels/states/${level.state.id}.json`

/** The level's consolidated report (the total and one row per area below). */
export const loadLevelReport = cached((path) => download<LevelReport>(path))
