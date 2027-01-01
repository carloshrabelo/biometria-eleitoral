import type { Offices } from '../api/database'
import type { Similarity } from '../domain/biometrics'
import { type FailureKind, registrationFailure } from '../domain/cases'
import { REGIONS, STATES } from '../map/drillDown'
import { similarity } from '../mocks/biometrics'
import { registrationFacts } from './voters'

/**
 * A registration compared with the first one of its case (the Dedos page): how much each finger and the face look alike,
 * by failure kind. The first registration of each case is the reference, so it has no record.
 */
export type FingerMatchRecord = {
  /** `<case>-<position>`, as in the Análise and the case page. */
  id: string
  caseId: string
  kind: 'duplicate' | 'plurality'
  failure: FailureKind
  stateId: string
  stateAbbr: string
  regionId: string
  similarity: Similarity
}

const STATE = new Map(STATES.map((state) => [state.id, state]))
const REGION_IDS = new Set(REGIONS.map((region) => region.id))

/** Every registration after the first of every case, compared with the first. */
export function fingerMatches(offices: Offices): FingerMatchRecord[] {
  return [...offices.zones.values()].flatMap((home) =>
    home.groups.flatMap((group) => {
      const facts = group.registrations.map(registrationFacts)
      return group.registrations.slice(1).map((registration, index): FingerMatchRecord => {
        const zone = offices.zones.get(registration.zoneId) ?? home
        const state = STATE.get(zone.stateId)
        const id = `${group.id}-${registration.position}`
        const failure = registrationFailure(facts[0], facts[index + 1])
        return {
          id,
          caseId: group.id,
          kind: group.kind,
          failure,
          stateId: zone.stateId,
          stateAbbr: state?.abbr ?? '',
          regionId: state && REGION_IDS.has(state.region) ? state.region : '',
          similarity: similarity(id, failure),
        }
      })
    }),
  )
}
