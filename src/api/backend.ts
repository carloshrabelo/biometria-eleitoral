import { filterReport } from '../data/consolidation'
import { type CaseSummary, caseSummaries } from '../data/caseSummaries'
import { type FingerMatchRecord, fingerMatches } from '../data/fingerMatches'
import { type QualityRecord, qualityRecords } from '../data/qualityRecords'
import { groupCase, registrationFacts, zoneCases } from '../data/voters'
import { caseFailure, type FailureKind } from '../domain/cases'
import { activeFilterCount, initialFilters, passesFilters } from '../domain/filters'
import type { AnalysisCase, AppliedFilters } from '../domain/types'
import { type Level, STATES } from '../map/drillDown'
import { panelData } from '../mocks/panelData'
import type { DuplicateGroup, LevelReport, ReenrollmentGroups, ZoneData } from '../data/schema'
import { type MapOffice, type Offices, loadLevelReport, loadOffices, reportPath } from './database'
import type { Office } from '../map/drillDown'

// The simulated backend: each function is a request, with a network's latency and the filters applied "on the server".
// Switching to a real API means replacing these functions' bodies; the UI only knows the hooks (./hooks.ts).

const STATE_REGION = new Map(STATES.map((state) => [state.id, state.region]))
const INITIAL_FILTER_OPTIONS = initialFilters(panelData.filters)

/** The network latency: 250 to 650 ms, or none with `VITE_API_LATENCY=0`. */
const LATENCY = Number(import.meta.env.VITE_API_LATENCY ?? Number.NaN)
const responder = async <T>(response: () => T | Promise<T>, signal?: AbortSignal): Promise<T> => {
  const wait = Number.isNaN(LATENCY) ? 250 + Math.random() * 400 : LATENCY
  await new Promise<void>((resolve, reject) => {
    const clock = setTimeout(resolve, wait)
    signal?.addEventListener('abort', () => {
      clearTimeout(clock)
      reject(signal.reason as Error)
    })
  })
  return response()
}

/** Each group's failure, worked out once. */
const FAILURE_OF = new WeakMap<DuplicateGroup, FailureKind>()
const failureOf = (group: DuplicateGroup) => {
  let failure = FAILURE_OF.get(group)
  if (!failure) FAILURE_OF.set(group, (failure = caseFailure(group.registrations.map(registrationFacts))))
  return failure
}

/** The zone with only the groups of the chosen failures (all of them when none is chosen). */
const withFailures = (zone: ZoneData, failures: readonly FailureKind[]): ZoneData =>
  failures.length ? { ...zone, groups: zone.groups.filter((group) => failures.includes(failureOf(group))) } : zone

/**
 * The office passes the filters: the scores of its zone and, with failures chosen, at least one case of those failures.
 */
const applyServerFilters = (filters: AppliedFilters, offices: Offices) => {
  const filtered = activeFilterCount(filters, INITIAL_FILTER_OPTIONS) > 0
  return (office: Office) => {
    if (!filtered) return true
    const zone = offices.zones.get(office.id)
    return (
      passesFilters(office, filters) && (!filters.failures.length || (!!zone && withFailures(zone, filters.failures).groups.length > 0))
    )
  }
}

/** GET /offices?filters: the offices (electoral zones) that pass the filters, each with its point. */
export async function fetchOffices(filters: AppliedFilters, signal?: AbortSignal): Promise<MapOffice[]> {
  const offices = await loadOffices()
  const passes = applyServerFilters(filters, offices)
  // With failures chosen, each office counts only the cases of those failures.
  const counted = ({ office, coordinate }: MapOffice): MapOffice => {
    const zone = offices.zones.get(office.id)
    if (!filters.failures.length || !zone) return { office, coordinate }
    const { groups } = withFailures(zone, filters.failures)
    return {
      office: {
        ...office,
        duplicates: groups.filter(({ kind }) => kind === 'duplicate').length,
        pluralities: groups.filter(({ kind }) => kind === 'plurality').length,
      },
      coordinate,
    }
  }
  return responder(() => offices.all.filter(({ office }) => passes(office)).map(counted), signal)
}

/**
 * GET /reports/:level?filters: the level's report. Without filters, the consolidated one (like a BI query); with
 * filters, rebuilt from the passing zones only.
 */
export async function fetchLevelReport(level: Level, filters: AppliedFilters, signal?: AbortSignal): Promise<LevelReport> {
  const report = await loadLevelReport(reportPath(level))
  if (activeFilterCount(filters, INITIAL_FILTER_OPTIONS) === 0) return responder(() => report, signal)
  const offices = await loadOffices()
  const passes = applyServerFilters(filters, offices)
  const passing = new Set(offices.all.filter(({ office }) => passes(office)).map(({ office }) => office.id))
  return responder(
    () =>
      filterReport(
        report,
        [...offices.zones.values()].map((zone) => withFailures(zone, filters.failures)),
        (id) => passing.has(id),
        (state) => STATE_REGION.get(state),
      ),
    signal,
  )
}

/** GET /offices/:zone/cases?filters: the zone's occurrence groups; none if the zone does not pass the filters. */
export async function fetchZoneCases(zoneId: string, filters: AppliedFilters, signal?: AbortSignal): Promise<AnalysisCase[]> {
  const offices = await loadOffices()
  const zone = offices.all.find(({ office }) => office.id === zoneId)?.office
  const passes = zone !== undefined && applyServerFilters(filters, offices)(zone)
  const zoneData = offices.zones.get(zoneId)
  return responder(() => (passes && zoneData ? zoneCases(withFailures(zoneData, filters.failures), offices) : []), signal)
}

/** The summaries, worked out once from the zones. */
let summaries: CaseSummary[] | undefined
const allSummaries = (offices: Offices) => (summaries ??= caseSummaries(offices))

/** GET /cases: every case, the most urgent first. The map's filters do not apply: each page filters on its own. */
export async function fetchCaseSummaries(signal?: AbortSignal): Promise<CaseSummary[]> {
  const offices = await loadOffices()
  return responder(() => allSummaries(offices), signal)
}

let records: QualityRecord[] | undefined
/** GET /quality: every registration with its collection quality and where it was collected (the Qualidade module). */
export async function fetchQualityRecords(signal?: AbortSignal): Promise<QualityRecord[]> {
  const offices = await loadOffices()
  return responder(() => (records ??= qualityRecords(offices)), signal)
}

let matches: FingerMatchRecord[] | undefined
/** GET /matches: every registration compared with the first of its case, finger by finger (the Dedos page). */
export async function fetchFingerMatches(signal?: AbortSignal): Promise<FingerMatchRecord[]> {
  const offices = await loadOffices()
  return responder(() => (matches ??= fingerMatches(offices)), signal)
}

/** An electoral zone's collection quality: its office, its state and its voters to re-enroll (zones.json). */
export type ZoneQuality = { office: Office; stateAbbr: string; regionId: string; reenrollment: ReenrollmentGroups }

let zoneQualities: ZoneQuality[] | undefined
/** GET /quality/zones: every electoral zone with its re-enrollment groups (the Exceções page). */
export async function fetchZoneQuality(signal?: AbortSignal): Promise<ZoneQuality[]> {
  const offices = await loadOffices()
  return responder(
    () =>
      (zoneQualities ??= offices.all.flatMap(({ office }) => {
        const zone = offices.zones.get(office.id)
        const state = STATES.find(({ id }) => id === office.stateId)
        return zone ? [{ office, stateAbbr: state?.abbr ?? '', regionId: state?.region ?? '', reenrollment: zone.reenrollment }] : []
      })),
    signal,
  )
}

/** A case with its zone (the office), or nothing if there is no such case. */
export type CaseWithZone = { case: AnalysisCase; zone: Office }

/** GET /cases/:id: the case, with the photos and biometrics of each registration, and its zone. */
export async function fetchCase(id: string, signal?: AbortSignal): Promise<CaseWithZone | undefined> {
  const offices = await loadOffices()
  return responder(() => {
    for (const zone of offices.zones.values()) {
      const group = zone.groups.find((candidate) => candidate.id === id)
      const office = group && offices.all.find(({ office }) => office.id === zone.id)?.office
      if (group && office) return { case: groupCase(group, offices), zone: office }
    }
    return undefined
  }, signal)
}
