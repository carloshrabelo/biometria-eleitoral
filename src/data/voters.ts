import { caseFailure, casePriority, type RegistrationFacts, registrationFailure } from '../domain/cases'
import type { AnalysisCase, AnalysisRegistration } from '../domain/types'
import { STATES } from '../map/drillDown'
import { registrationPhoto } from '../mocks/avatar'
import { collectionQuality, similarity } from '../mocks/biometrics'
import type { DuplicateGroup, Registration, ZoneData } from './schema'
import type { Offices } from '../api/database'

const STATE_ABBR = new Map(STATES.map((state) => [state.id, state.abbr]))

/** What the case rules read from a raw registration. */
export const registrationFacts = ({ name, voterRegistration, status, zoneId }: Registration): RegistrationFacts => ({
  name,
  voterId: voterRegistration,
  status,
  zoneId,
})

/** One occurrence group in the Análise's shape; the zone, municipality and state of each registration come from the zones. */
export function groupCase(group: DuplicateGroup, offices: Offices): AnalysisCase {
  const facts = group.registrations.map(registrationFacts)
  const registration = (source: Registration, position: number): AnalysisRegistration => {
    const first = group.registrations[0]
    const firstSex = first.sex
    // The same name as the first one: the same person registered again, with the face unchanged.
    const sameName = position > 0 && source.name.toLowerCase() === first.name.toLowerCase()
    const id = `${group.id}-${source.position}`
    const zoneOfRegistration = offices.zones.get(source.zoneId)
    return {
      id,
      name: source.name,
      stateAbbr: STATE_ABBR.get(zoneOfRegistration?.stateId ?? '') ?? '',
      municipality: zoneOfRegistration ? offices.municipalityName(zoneOfRegistration.municipalityId) : '',
      zoneLabel: zoneOfRegistration ? `Zona ${zoneOfRegistration.number}` : '',
      zoneId: source.zoneId,
      coordinate: zoneOfRegistration && [zoneOfRegistration.lon, zoneOfRegistration.lat],
      status: source.status,
      voterId: source.voterRegistration,
      birthDate: source.birthDate,
      sex: source.sex,
      // The photo is illustrated (DiceBear), never of a real person; a sex other than the first one's is another image;
      // the same name, the same face.
      photo: registrationPhoto(group.id, id, position, source.sex, firstSex, sameName),
      quality: collectionQuality(id),
      similarity: position > 0 ? similarity(id, registrationFailure(facts[0], facts[position])) : undefined,
      failure: position > 0 ? registrationFailure(facts[0], facts[position]) : undefined,
    }
  }
  return {
    id: group.id,
    registrations: group.registrations.map(registration),
    failure: caseFailure(facts),
    priority: casePriority(facts),
  }
}

/** The zone's occurrence groups in the Análise's shape, the most urgent first (by priority, then in file order). */
export function zoneCases(zone: ZoneData | undefined, offices: Offices): AnalysisCase[] {
  if (!zone) return []
  return zone.groups.map((group) => groupCase(group, offices)).sort((a, b) => b.priority - a.priority)
}
