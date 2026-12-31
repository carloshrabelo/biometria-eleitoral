import type { Offices } from '../api/database'
import { matchedFingers, similarityScore } from '../domain/biometrics'
import { caseFailure, casePriority, type FailureKind, type RegistrationFacts, registrationFailure } from '../domain/cases'
import { similarity } from '../mocks/biometrics'
import { STATES } from '../map/drillDown'
import { registrationFacts } from './voters'

/** A case in the lists (triage, ranking, search): what they show, without the photos and biometrics of each registration. */
export type CaseSummary = {
  id: string
  kind: 'duplicate' | 'plurality'
  /** The case's zone (that of its first registration). */
  zoneId: string
  zoneName: string
  zoneNumber: number
  /** Where the case's zone is (lon, lat), for the maps of the pages. */
  zoneCoordinate: [number, number]
  stateId: string
  stateAbbr: string
  municipality: string
  registrations: number
  /** How many zones and states its registrations are in. */
  zones: number
  states: number
  failure: FailureKind
  priority: number
  /** The names of the registrations (fictitious), for the search. */
  names: string[]
  /** The voter IDs (fictitious), for the search. */
  voterIds: string[]
  /** What the case rules read from each registration: to work the case out again after the triage. */
  facts: RegistrationFacts[]
  /** From the second registration on: its similarity to the first one, in short (simulated). */
  similarities: RegistrationSimilarity[]
}

export type RegistrationSimilarity = { failure: FailureKind; score: number; matched: number; face: number }

const ABBR = new Map(STATES.map((state) => [state.id, state.abbr]))

/** Every case of every zone, the most urgent first. */
export function caseSummaries(offices: Offices): CaseSummary[] {
  return [...offices.zones.values()]
    .flatMap((zone) =>
      zone.groups.map((group): CaseSummary => {
        const facts = group.registrations.map(registrationFacts)
        return {
          id: group.id,
          kind: group.kind,
          zoneId: zone.id,
          zoneName: `${zone.number}ª Zona Eleitoral (${offices.municipalityName(zone.municipalityId)})`,
          zoneNumber: zone.number,
          zoneCoordinate: [zone.lon, zone.lat],
          stateId: zone.stateId,
          stateAbbr: ABBR.get(zone.stateId) ?? '',
          municipality: offices.municipalityName(zone.municipalityId),
          registrations: group.registrations.length,
          zones: new Set(facts.map(({ zoneId }) => zoneId)).size,
          states: new Set(facts.map(({ zoneId }) => offices.zones.get(zoneId)?.stateId ?? zone.stateId)).size,
          failure: caseFailure(facts),
          priority: casePriority(facts),
          names: [...new Set(group.registrations.map(({ name }) => name))],
          voterIds: group.registrations.map(({ voterRegistration }) => voterRegistration),
          facts,
          similarities: group.registrations.slice(1).map(({ position }, index) => {
            const failure = registrationFailure(facts[0], facts[index + 1])
            const measured = similarity(`${group.id}-${position}`, failure)
            return { failure, score: similarityScore(measured), matched: matchedFingers(measured), face: measured.face }
          }),
        }
      }),
    )
    .sort((a, b) => b.priority - a.priority)
}
