import type { CollectionQuality, Similarity } from './biometrics'
import type { FailureKind } from './cases'
import type { Sex, VoterStatus } from '../data/schema'
/**
 * The domain types, from the reference screens (assets/). They are the contract the mocks follow today and the API will
 * follow later (see "Fundação" in the TODO).
 */

/** The base maps the map can draw (src/map/config.ts). */
export type BaseMapId = 'streets' | 'humanitarian' | 'relief' | 'topographic' | 'satellite' | 'light' | 'dark'
/** A base map of the "Mapa de fundo" panel; its name and description come from the texts (map:baseMaps). */
export type BaseMap = { id: BaseMapId }

/** A class in a layer's legend: the color (or a CSS gradient), what it means and how many voters are in it. */
export type LegendItem = {
  label: string
  /** The swatch: a colour or a gradient; empty, none. */
  color: string
  registrations: number
  /** In the Ocorrências layer, the item of a kind of occurrence: it has the eye that shows or hides it. */
  kind?: OccurrenceKind
  /** The kind is hidden (the map does not count it). */
  hidden?: boolean
  /** A line above it sets it apart from the items before (the classes or the scale after the kinds; the cluster). */
  separated?: boolean
}

export type OccurrenceKind = 'duplicates' | 'pluralities'

/**
 * The legend's layers. The offices are points; the others paint the shapes of the current level. The re-enrollment
 * ones follow the re-enrollment indicators (src/domain/reenrollment.ts).
 */
export type LayerId = 'offices' | 'face-and-fingerprint' | 'face-only' | 'fingerprint-only' | 'occurrences' | 'top-pluralities'

/**
 * A layer of the "Legenda" panel. The thematic ones are a copy of the level's shapes, overlaid and painted by the
 * classes (`items`); the same configuration applies on the levels below. `opacity` from 0 to 100. The list order is the
 * map's: the first one is on top. The title and the note come from the texts, in the current language (`layerTitle`,
 * `layerNote` in src/domain/displays.ts).
 */
export type LegendLayer = {
  id: LayerId
  visible: boolean
  opacity: number
  items: LegendItem[]
  /** Ocorrências: the zones as points (each one, clustered or as heat) or the areas; Top 10: points or clusters. */
  display?: LayerDisplay
  /** Only in the Ocorrências layer: which kinds of occurrences it counts. */
  kinds?: OccurrenceKinds
}

/** What the Ocorrências layer shows: the duplicates and the pluralities (at least one of them). */
export type OccurrenceKinds = { duplicates: boolean; pluralities: boolean }

/** How the Ocorrências layer shows on the map: each zone, the clustered zones, the heat map or the areas' shapes. */
export type LayerDisplay = 'points' | 'cluster' | 'heat' | 'shape'

/**
 * The numbers of an area or of the current level (popup and "Totalizadores"). Below the thresholds is Face ou Digital
 * (any problem); face and fingerprint include those with both bad, also counted in `faceAndFingerprint`.
 */
export type Totals = {
  totalVoters: number
  aboveThresholds: number
  belowThresholds: number
  faceAndFingerprint: number
  fingerprint: number
  face: number
}

export type Range = { min: number; max: number }

/** The filters applied in the "Filtros" panel. */
export type AppliedFilters = {
  face: [number, number]
  fingerprints: [number, number]
  fingerprintCount: number
  /** Only the cases with these failures (src/domain/cases.ts); none, every case. */
  failures: FailureKind[]
}

/** The filters of the "Filtros" panel: score ranges and how many fingerprints count toward the index. */
export type FilterOptions = {
  faceScore: Range & { limits: Range }
  fingerprintScore: Range & { limits: Range }
  fingerprintCount: { value: number; limits: Range }
}

export type Hand = 'left' | 'right'
export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'little'

/** A registration of the "Análise" panel; `voterId` with only the 12 digits. */
export type AnalysisRegistration = {
  id: string
  name: string
  stateAbbr: string
  municipality: string
  /** The electoral zone's number (shown as t('common:zone')). */
  zoneNumber?: number
  /** The electoral zone code and where its pin sits on the map (lon, lat). */
  zoneId: string
  coordinate?: [number, number]
  status: VoterStatus
  voterId: string
  /** The birth date (ISO 8601). */
  birthDate?: string
  sex?: Sex
  /** The photo (URL); without it, the silhouette. In the mocks, illustrated, never of a real person. */
  photo?: string
  /** The collection quality of this registration (src/domain/biometrics.ts). */
  quality: CollectionQuality
  /** From the second registration on: how much its biometrics look like the first one's. */
  similarity?: Similarity
  /** The failure compared with the first registration of the case; the first one has none (it is the reference). */
  failure?: FailureKind
}

/** An occurrence group: registrations the biometrics say are the same person (two: duplicate; more: plurality). */
export type AnalysisCase = {
  id: string
  registrations: AnalysisRegistration[]
  /** The case's failure (the most serious of its registrations) and its priority (src/domain/cases.ts). */
  failure: FailureKind
  priority: number
}

/** Everything the panels show. */
export type PanelData = {
  level: { path: string[] }
  baseMaps: BaseMap[]
  layers: LegendLayer[]
  filters: FilterOptions
}
