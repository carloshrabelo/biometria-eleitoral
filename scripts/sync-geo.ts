// Downloads from IBGE the meshes of Brazil by region and by state (minimum quality, enough for the drill down) and
// writes them to src/map/geo/ with each area's name, abbreviation and region. The municipality meshes, one per state,
// go to public/geo/municipalities/<UF>.geo.json, and one point per municipality goes to public/geo/seats.json.
// Usage: pnpm sync:geo
// Source: IBGE's meshes and localities API (servicodados.ibge.gov.br), public data.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { generateSeats } from './generate-seats.ts'

type IbgeMunicipality = { id: number; name: string }
type IbgeState = { id: number; abbr: string; name: string; region: { id: number; abbr: string; name: string } }
type FeatureCollectionJson = {
  type: 'FeatureCollection'
  features: { type: 'Feature'; geometry: unknown; properties: Record<string, unknown> }[]
}

const stateMeshUrl = (state: number) =>
  `https://servicodados.ibge.gov.br/api/v3/malhas/estados/${state}?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=municipio`
const municipalitiesUrl = (state: number) => `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${state}/municipios`
const MESH_URL = 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo%2Bjson&qualidade=minima'
const STATES_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados'

async function download<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} at ${url}`)
  return (await response.json()) as T
}

const [regions, states, ibgeStates] = await Promise.all([
  download<FeatureCollectionJson>(`${MESH_URL}&intrarregiao=regiao`),
  download<FeatureCollectionJson>(`${MESH_URL}&intrarregiao=UF`),
  download<IbgeState[]>(STATES_URL),
])

const regionById = new Map(ibgeStates.map(({ region }) => [region.id, region]))
const stateById = new Map(ibgeStates.map((state) => [state.id, state]))

const withProperties = (collection: FeatureCollectionJson, properties: (id: number) => Record<string, unknown>): FeatureCollectionJson => ({
  type: 'FeatureCollection',
  features: collection.features
    .map((feature) => ({ ...feature, properties: properties(Number(feature.properties.codarea)) }))
    .sort((a, b) => String(a.properties.nome).localeCompare(String(b.properties.nome), 'pt-BR')),
})

const destination = resolve(import.meta.dirname, '..', 'src', 'map', 'geo')
mkdirSync(destination, { recursive: true })

const save = (file: string, collection: FeatureCollectionJson, dir = destination) => {
  writeFileSync(join(dir, file), `${JSON.stringify(collection)}\n`)
  console.log(`${file}: ${collection.features.length} areas`)
}

save(
  'regions.geo.json',
  withProperties(regions, (id) => {
    const region = regionById.get(id)
    if (!region) throw new Error(`Region ${id} has no name`)
    return { kind: 'region', id: String(id), abbr: region.abbr, name: region.name }
  }),
)
save(
  'ufs.geo.json',
  withProperties(states, (id) => {
    const state = stateById.get(id)
    if (!state) throw new Error(`State ${id} has no name`)
    return { kind: 'state', id: String(id), abbr: state.abbr, name: state.name, region: String(state.region.id) }
  }),
)

const municipalitiesDestination = resolve(import.meta.dirname, '..', 'public', 'geo', 'municipalities')
mkdirSync(municipalitiesDestination, { recursive: true })
// One state at a time, so as not to overload the IBGE API.
for (const state of ibgeStates) {
  const [mesh, municipalities] = await Promise.all([
    download<FeatureCollectionJson>(stateMeshUrl(state.id)),
    download<IbgeMunicipality[]>(municipalitiesUrl(state.id)),
  ])
  const nameById = new Map(municipalities.map(({ id, name }) => [id, name]))
  save(
    `${state.abbr}.geo.json`,
    withProperties(mesh, (id) => {
      const name = nameById.get(id)
      if (!name) throw new Error(`Municipality ${id} has no name`)
      return { kind: 'municipality', id: String(id), name, state: String(state.id) }
    }),
    municipalitiesDestination,
  )
}

// One point per municipality, for the offices at any level.
generateSeats()
