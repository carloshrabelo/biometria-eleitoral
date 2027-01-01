import type { Offices } from '../api/database'
import { type CollectionQuality, type QualityVerdict, qualityVerdict } from '../domain/biometrics'
import type { Sex, VoterStatus } from './schema'
import { REGIONS, STATES } from '../map/drillDown'
import { collectionDate, collectionQuality } from '../mocks/biometrics'

/** One registration in the Qualidade module: its collection quality in full and where it was collected. */
export type QualityRecord = {
  /** `<case>-<position>`, the registration's id in the Análise and the case page. */
  id: string
  caseId: string
  position: number
  name: string
  /** The voter ID (12 digits), the birth date (ISO) and the status, as in the case. */
  voterId: string
  birthDate: string
  status: VoterStatus
  sex?: Sex
  /** What the illustrated photo needs (src/mocks/avatar.ts): the first registration's sex and whether the name repeats. */
  firstSex?: Sex
  sameName: boolean
  zoneId: string
  /** The zone's number and municipality (shown as t('common:zoneOfMunicipality')). */
  zoneNumber: number
  municipality: string
  stateId: string
  stateAbbr: string
  regionId: string
  regionName: string
  quality: CollectionQuality
  verdict: QualityVerdict
  /** When it was collected (ISO date, invented: src/mocks/biometrics.ts). */
  collectedAt: string
}

const STATE = new Map(STATES.map((state) => [state.id, state]))
const REGION = new Map(REGIONS.map((region) => [region.id, region]))

/** Every registration of every case, each in its own zone. */
export function qualityRecords(offices: Offices): QualityRecord[] {
  return [...offices.zones.values()].flatMap((home) =>
    home.groups.flatMap((group) => {
      const first = group.registrations[0]
      return group.registrations.map((registration, index): QualityRecord => {
        const zone = offices.zones.get(registration.zoneId) ?? home
        const state = STATE.get(zone.stateId)
        const region = REGION.get(state?.region ?? '')
        const id = `${group.id}-${registration.position}`
        const quality = collectionQuality(id)
        const verdict = qualityVerdict(quality)
        return {
          id,
          caseId: group.id,
          position: index,
          name: registration.name,
          voterId: registration.voterRegistration,
          birthDate: registration.birthDate,
          status: registration.status,
          sex: registration.sex,
          firstSex: first.sex,
          sameName: index > 0 && registration.name.toLowerCase() === first.name.toLowerCase(),
          zoneId: zone.id,
          zoneNumber: zone.number,
          municipality: offices.municipalityName(zone.municipalityId),
          stateId: zone.stateId,
          stateAbbr: state?.abbr ?? '',
          regionId: region?.id ?? '',
          regionName: region?.name ?? '',
          quality,
          verdict,
          collectedAt: collectionDate(id, verdict === 'ok'),
        }
      })
    }),
  )
}
