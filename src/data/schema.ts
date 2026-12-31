/**
 * The files in `public/data`, with English keys. Like a BI semantic layer (OBIEE): the raw data lives in the electoral
 * zones, all in `zones.json`, and each drill-down level has its own consolidated report, which the app fetches when it
 * opens the level. The files are ready-made and the voter data is fictitious.
 */

/** An area's voters in four groups that do not overlap: only the face bad, only the fingerprints, both, neither. */
export type ReenrollmentGroups = { faceOnly: number; fingerprintOnly: number; both: number; none: number }

/** An area's occurrences: groups of registrations of the same person (2: duplicate; 3 or more: plurality). */
export type DuplicateMeasures = { occurrences: number; duplicates: number; pluralities: number; registrations: number }

/** An electoral zone (the office), with the average scores of its voters. */
export type Zone = {
  /** The zone code. */
  id: string
  /** The state (IBGE code). */
  stateId: string
  /** The seat municipality (IBGE code). */
  municipalityId: string
  /** The zone number within the state. */
  number: number
  lon: number
  lat: number
  /** The average face score (0 to 100). */
  faceAverage: number
  /** The average fingerprint score (0 to 100). */
  fingerprintAverage: number
  /** How many fingerprints per voter are above the threshold, on average. */
  fingerprintsAboveThreshold: number
}

export type VoterStatus = 'REGULAR' | 'CANCELED' | 'SUSPENDED' | 'RELEASED' | 'NOT_RELEASED'
export type Sex = 'F' | 'M'

/** A registration of an occurrence group. */
export type Registration = {
  /** The registration's order in the group, from 1. */
  position: number
  name: string
  /** From the first name (the source data does not have it). */
  sex: Sex
  /** ISO 8601 (yyyy-mm-dd). */
  birthDate: string
  /** The voter ID number (12 digits). */
  voterRegistration: string
  /** The voter's key in the source database. */
  voterKey: string
  status: VoterStatus
  /** The registration's zone (may differ from the group's). */
  zoneId: string
}

export type DuplicateGroup = { id: string; kind: 'duplicate' | 'plurality'; registrations: Registration[] }

/**
 * An item of `zones.json`: the zone and its raw data, the re-enrollment and the occurrence groups (the groups whose
 * first registration is in it).
 */
export type ZoneData = Zone & { reenrollment: ReenrollmentGroups; groups: DuplicateGroup[] }

export type Level = 'country' | 'region' | 'state'

/** A report row: an area and its measures. */
export type ReportRow = { id: string; name: string; reenrollment: ReenrollmentGroups; duplicates: DuplicateMeasures }

/**
 * `levels/country.json`, `levels/regions/<id>.json`, `levels/states/<id>.json`: the report of a drill-down level, with
 * its total and one row per area below it (regions, states or electoral zones).
 */
export type LevelReport = { level: Level; id: string; name: string; total: ReportRow; rows: ReportRow[] }
