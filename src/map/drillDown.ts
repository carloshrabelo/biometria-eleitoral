import regioesGeo from './geo/regions.geo.json'
import ufsGeo from './geo/ufs.geo.json'
import { placeName } from '../i18n/places'

export type Region = { kind: 'region'; id: string; abbr: string; name: string }
export type State = { kind: 'state'; id: string; abbr: string; name: string; region: string }
/**
 * The office of an electoral zone (the point in `zones.json`; `id` is the zone code). The averages are of the scores
 * of the zone's sample voters; `fingerprintsAbove`, how many fingerprints per voter pass the threshold, on average.
 */
export type Office = {
  kind: 'office'
  id: string
  /** The name as the data has it (Portuguese); show `placeName(office)`, which follows the language. */
  name: string
  /** The municipality's name, for the translated name. */
  municipality?: string
  /** The zone number in the state (made up at import for those that come without a number). */
  number: number
  municipalityId: string
  stateId: string
  faceAverage: number
  fingerprintAverage: number
  fingerprintsAbove: number
  /** The zone's groups of 2 registrations of the same person. */
  duplicates: number
  /** The zone's groups of 3 or more registrations of the same person. */
  pluralities: number
}
/** Any area of the map. Municipality and office are the last level for now. */
/** A municipality: in a state, the shapes of the Ocorrências layer (src/geo/municipalities); the last level. */
export type Municipality = { kind: 'municipality'; id: string; name: string; state: string }
export type Area = Region | State | Office | Municipality

/** Where the drill down is: the country by regions, a region by states, or a state by municipalities. */
export type Level = { kind: 'country' } | { kind: 'region'; region: Region } | { kind: 'state'; region: Region; state: State }

export const COUNTRY: Level = { kind: 'country' }

export const REGIONS = regioesGeo.features.map((feature) => feature.properties as Region)
export const STATES = ufsGeo.features.map((feature) => feature.properties as State)

const regionOf = (state: State) => {
  const region = REGIONS.find(({ id }) => id === state.region)
  if (!region) throw new Error(`State ${state.abbr} has no region`)
  return region
}

/** Can we drill down from the area? Municipality and office have no level below yet. */
export const canEnter = (area: Area): area is Region | State => area.kind === 'region' || area.kind === 'state'

/** The drill down level for the area: a region opens its states; a state, its municipalities. */
export function enter(area: Region | State): Level {
  return area.kind === 'region' ? { kind: 'region', region: area } : { kind: 'state', region: regionOf(area), state: area }
}

/** One level up; the country stays at the country. */
export function goUp(level: Level): Level {
  return level.kind === 'state' ? { kind: 'region', region: level.region } : COUNTRY
}

/** The level's areas that ship in the bundle: the country's regions or the region's states. In a state, the electoral
 * zones come from `useOffices`. */
export function childAreas(level: Level): (Region | State)[] {
  if (level.kind === 'country') return REGIONS
  if (level.kind === 'region') return STATES.filter((state) => state.region === level.region.id)
  return []
}

/** The breadcrumb trail, from the country to the current level, with the level each item leads to. */
export function breadcrumb(level: Level): { label: string; level: Level }[] {
  const items = [{ label: placeName(COUNTRY), level: COUNTRY }]
  if (level.kind !== 'country') items.push({ label: placeName(level.region), level: { kind: 'region', region: level.region } })
  if (level.kind === 'state') items.push({ label: level.state.name, level })
  return items
}
