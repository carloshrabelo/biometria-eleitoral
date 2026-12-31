import type { DuplicateGroup, DuplicateMeasures, LevelReport, ReenrollmentGroups, ReportRow } from './schema.ts'

// The consolidation of the data by area. The reports in public/data are ready-made (fictitious data); the app redoes
// the level's report with only the zones that pass the filters. It imports types only.

export const sumGroups = (list: readonly ReenrollmentGroups[]): ReenrollmentGroups =>
  list.reduce(
    (sum, g) => ({
      faceOnly: sum.faceOnly + g.faceOnly,
      fingerprintOnly: sum.fingerprintOnly + g.fingerprintOnly,
      both: sum.both + g.both,
      none: sum.none + g.none,
    }),
    { faceOnly: 0, fingerprintOnly: 0, both: 0, none: 0 },
  )

/** The occurrence measures of a list of groups. */
export function measures(groups: readonly DuplicateGroup[]): DuplicateMeasures {
  const duplicates = groups.filter((group) => group.kind === 'duplicate').length
  return {
    occurrences: groups.length,
    duplicates,
    pluralities: groups.length - duplicates,
    registrations: groups.reduce((sum, group) => sum + group.registrations.length, 0),
  }
}

export const sumMeasures = (list: readonly DuplicateMeasures[]): DuplicateMeasures =>
  list.reduce(
    (sum, m) => ({
      occurrences: sum.occurrences + m.occurrences,
      duplicates: sum.duplicates + m.duplicates,
      pluralities: sum.pluralities + m.pluralities,
      registrations: sum.registrations + m.registrations,
    }),
    { occurrences: 0, duplicates: 0, pluralities: 0, registrations: 0 },
  )

type ZoneInput = { reenrollment: ReenrollmentGroups; groups: DuplicateGroup[] }

/** An area's row from the raw data of its zones: sums the re-enrollment and measures the occurrences. */
export function consolidate(id: string, name: string, zones: readonly ZoneInput[]): ReportRow {
  return {
    id,
    name,
    reenrollment: sumGroups(zones.map((zone) => zone.reenrollment)),
    duplicates: measures(zones.flatMap((zone) => zone.groups)),
  }
}

/** An area's row that sums the rows of the areas below it. */
export function sumRows(id: string, name: string, rows: readonly ReportRow[]): ReportRow {
  return {
    id,
    name,
    reenrollment: sumGroups(rows.map((row) => row.reenrollment)),
    duplicates: sumMeasures(rows.map((row) => row.duplicates)),
  }
}

/**
 * The level's report redone with only the zones that pass: each row (region, state or zone, depending on the level)
 * consolidates its zones that pass, and the total sums the rows. An area with no zone that passes is zeroed.
 */
export function filterReport(
  report: LevelReport,
  zones: readonly (ZoneInput & { id: string; stateId: string })[],
  passes: (zoneId: string) => boolean,
  stateRegion: (ufId: string) => string | undefined,
): LevelReport {
  const rowOf = (rowId: string, zone: { id: string; stateId: string }) =>
    report.level === 'country'
      ? stateRegion(zone.stateId) === rowId
      : report.level === 'region'
        ? zone.stateId === rowId
        : zone.id === rowId
  const filterParam = zones.filter((zone) => passes(zone.id))
  const rows = report.rows.map(({ id, name }) =>
    consolidate(
      id,
      name,
      filterParam.filter((zone) => rowOf(id, zone)),
    ),
  )
  return { ...report, total: sumRows(report.total.id, report.total.name, rows), rows }
}
