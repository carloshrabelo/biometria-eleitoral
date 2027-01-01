import type { ZoneQuality } from '../../api/backend'
import { groupsTotal, type Indicator } from '../../domain/reenrollment'

/**
 * Management by exception: the electoral zones whose share of voters to re-enroll goes past a limit, the worst first.
 * Pure, so it is tested on its own (exceptions.test.ts).
 */

/** What to look at, in the control's order: any problem first (the map's Face ou Digital). */
export const EXCEPTION_INDICATORS: readonly Indicator[] = ['faceOrFingerprint', 'face', 'fingerprint', 'faceAndFingerprint']

/** The limits offered, in percent of the zone's voters. */
export const LIMITS: readonly number[] = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80]

/**
 * The default: Face ou Digital above 70%. Most zones have half their voters or more to re-enroll (the median is about
 * 55%), so a lower limit lists most of the country; at 70% about one zone in sixteen stands out.
 */
export const DEFAULT_CRITERION = { indicator: 'faceOrFingerprint', limit: 70 } as const satisfies { indicator: Indicator; limit: number }

/** The groups each indicator counts as "to re-enroll": face only, fingerprint only, both. */
export const COUNTED_GROUPS: Record<Indicator, { faceOnly: boolean; fingerprintOnly: boolean; both: boolean }> = {
  faceOrFingerprint: { faceOnly: true, fingerprintOnly: true, both: true },
  face: { faceOnly: true, fingerprintOnly: false, both: true },
  fingerprint: { faceOnly: false, fingerprintOnly: true, both: true },
  faceAndFingerprint: { faceOnly: false, fingerprintOnly: false, both: true },
}

/** How many of the zone's voters the indicator counts to re-enroll. */
export function reenrollCount(indicator: Indicator, groups: ZoneQuality['reenrollment']) {
  const counted = COUNTED_GROUPS[indicator]
  return (
    (counted.faceOnly ? groups.faceOnly : 0) + (counted.fingerprintOnly ? groups.fingerprintOnly : 0) + (counted.both ? groups.both : 0)
  )
}

/** A zone past the limit: its voters, those to re-enroll, the share (percent) and how far past the limit (points). */
export type ExceptionZone = {
  zone: ZoneQuality
  voters: number
  reenroll: number
  share: number
  excess: number
}

/** The criterion: what to look at, the limit (percent) and the layout's region and state ('' for all). */
export type ExceptionCriterion = { indicator: Indicator; limit: number; region: string; state: string }

export type Exceptions = {
  /** The zones past the limit, the largest share first. */
  zones: ExceptionZone[]
  /** The zones of the region and state (with voters), past the limit or not. */
  considered: number
  /** Voters to re-enroll in the exception zones. */
  reenroll: number
  /** Voters to re-enroll in every zone considered. */
  reenrollAll: number
  /** The exception zones' share of every voter to re-enroll in the area (percent; 0 with none). */
  shareOfAll: number
  /** The largest share among the zones considered (percent), to say how close the list is when it is empty. */
  highestShare: number
}

/** The zones past the limit in the region and state, the worst first (then the most voters to re-enroll, then the code). */
export function exceptionZones(zones: readonly ZoneQuality[], { indicator, limit, region, state }: ExceptionCriterion): Exceptions {
  let considered = 0
  let reenrollAll = 0
  let highestShare = 0
  const passing: ExceptionZone[] = []
  for (const zone of zones) {
    if ((region && zone.regionId !== region) || (state && zone.office.stateId !== state)) continue
    const voters = groupsTotal(zone.reenrollment)
    if (voters === 0) continue
    const reenroll = reenrollCount(indicator, zone.reenrollment)
    const share = (reenroll / voters) * 100
    considered++
    reenrollAll += reenroll
    highestShare = Math.max(highestShare, share)
    if (share > limit) passing.push({ zone, voters, reenroll, share, excess: share - limit })
  }
  passing.sort((a, b) => b.share - a.share || b.reenroll - a.reenroll || a.zone.office.id.localeCompare(b.zone.office.id))
  const reenroll = passing.reduce((sum, { reenroll }) => sum + reenroll, 0)
  return {
    zones: passing,
    considered,
    reenroll,
    reenrollAll,
    shareOfAll: reenrollAll > 0 ? (reenroll / reenrollAll) * 100 : 0,
    highestShare,
  }
}
