import { type CollectionQuality, FINGERS, nfiqOf, type Similarity } from '../domain/biometrics'
import type { CaseOutcome } from '../domain/cases'
import { sequence } from './random'

// The data has no biometric scores: these are drawn from the registration (or the case), the same on every visit.

/** The collection quality of a registration: most collections are good, about one in five has a weak face or fingers. */
export function collectionQuality(registrationId: string): CollectionQuality {
  const random = sequence(`quality-${registrationId}`)
  const between = (min: number, max: number) => Math.round(min + random() * (max - min))
  const weakFace = random() < 0.15
  const weakFingers = random() < 0.2
  return {
    face: weakFace ? between(45, 89) : between(90, 100),
    fingers: FINGERS.map((finger) => {
      // A weak collection has a few poor fingers; the little fingers come out worse.
      const poor = (weakFingers && random() < 0.55) || random() < (finger.finger === 'little' ? 0.12 : 0.04)
      const score = poor ? between(20, 79) : between(80, 100)
      return { ...finger, score, nfiq: nfiqOf(score) }
    }),
  }
}

/**
 * How much a registration looks like the first one of its case, by failure kind: a system copy is the same collection
 * (all near 100); a re-enrollment is the same person collected again (high, most fingers match); a sign of fraud is the
 * same fingerprints under another name, with another face (fingers match, the face does not).
 */
export function similarity(registrationId: string, failure: CaseOutcome | undefined): Similarity {
  const random = sequence(`similarity-${registrationId}`)
  const between = (min: number, max: number) => Math.round(min + random() * (max - min))
  const [face, matchChance, high, low] =
    failure === 'system'
      ? [between(97, 100), 1, [96, 100], [96, 100]]
      : failure === 'reenrollment'
        ? [between(82, 98), 0.85, [72, 98], [30, 59]]
        : [between(20, 55), 0.75, [65, 95], [15, 59]]
  return {
    face,
    fingers: FINGERS.map((finger) => {
      const [min, max] = random() < matchChance ? high : low
      return { ...finger, score: between(min, max) }
    }),
  }
}
