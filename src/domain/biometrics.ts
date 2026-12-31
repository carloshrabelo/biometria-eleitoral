import type { FingerName, Hand } from './types'
import i18n from '../i18n'

/**
 * Two different measures, kept apart:
 * - **collection quality**: how good the face and each fingerprint captured at enrollment are, 0 to 100, plus NFIQ for
 *   the fingerprints (1 best, 5 worst, the NIST scale). Below the thresholds, the voter must be re-enrolled. It belongs
 *   to each registration, the first one included.
 * - **similarity to the reference**: how much the biometrics of a registration look like those of the first one of its
 *   case, 0 to 100, finger by finger; a finger over MATCH_THRESHOLD "matched". It is what joined the registrations in a
 *   case, so it exists from the second registration on.
 */
export type Finger = { hand: Hand; finger: FingerName }
export type FingerQuality = Finger & { score: number; nfiq: Nfiq }
export type CollectionQuality = { face: number; fingers: FingerQuality[] }
export type FingerSimilarity = Finger & { score: number }
export type Similarity = { face: number; fingers: FingerSimilarity[] }
export type Nfiq = 1 | 2 | 3 | 4 | 5

/** The ten fingers, from the left thumb to the right little finger. */
export const FINGERS: Finger[] = (['left', 'right'] as const).flatMap((hand) =>
  (['thumb', 'index', 'middle', 'ring', 'little'] as const).map((finger) => ({ hand, finger })),
)

/** The quality thresholds of the original system's filters: the face from 90 and a fingerprint from 80. */
export const QUALITY_THRESHOLD = { face: 90, finger: 80 }
/** How many fingerprints must reach the threshold for the collection to pass. */
export const GOOD_FINGERS_NEEDED = 6
/** A finger matched the reference's from this similarity on. */
export const MATCH_THRESHOLD = 60

/** NFIQ from the 0–100 score: 1 from 85, 2 from 70, 3 from 55, 4 from 40, 5 below. */
export const nfiqOf = (score: number): Nfiq => (score >= 85 ? 1 : score >= 70 ? 2 : score >= 55 ? 3 : score >= 40 ? 4 : 5)

/** The fingerprints at or over the quality threshold. */
export const goodFingers = ({ fingers }: CollectionQuality) => fingers.filter(({ score }) => score >= QUALITY_THRESHOLD.finger).length

/** What the collection needs: nothing, or re-enrolling the face, the fingerprints or both. */
export type QualityVerdict = 'ok' | 'face' | 'fingerprints' | 'both'
export function qualityVerdict(quality: CollectionQuality): QualityVerdict {
  const face = quality.face < QUALITY_THRESHOLD.face
  const fingers = goodFingers(quality) < GOOD_FINGERS_NEEDED
  return face && fingers ? 'both' : face ? 'face' : fingers ? 'fingerprints' : 'ok'
}
/** The verdicts, from the good one. */
export const QUALITY_VERDICT_ORDER: readonly QualityVerdict[] = ['ok', 'face', 'fingerprints', 'both']
/** The verdict's name in the current language ("Recadastrar a face"). */
export const qualityVerdictLabel = (verdict: QualityVerdict) => i18n.t(`common:qualityVerdict.${verdict}`)

/** The fingers that matched the reference's. */
export const matchedFingers = ({ fingers }: Similarity) => fingers.filter(({ score }) => score >= MATCH_THRESHOLD).length

/** The overall similarity: the average of the matched fingers (0 when none matched). */
export function similarityScore(similarity: Similarity) {
  const matched = similarity.fingers.filter(({ score }) => score >= MATCH_THRESHOLD)
  return matched.length ? Math.round(matched.reduce((sum, { score }) => sum + score, 0) / matched.length) : 0
}
