import { createAvatar } from '@dicebear/core'
import * as lorelei from '@dicebear/lorelei'
import { hashRandom } from './random'

type Variants = { default: string[] }
const { hair: HAIR_STYLES, glasses: GLASSES } = lorelei.schema.properties as unknown as { hair: Variants; glasses: Variants }
const BACKGROUNDS = ['e8eef8', 'f3ece2', 'e6f0e8', 'f2e6ee', 'efefef']

/** An item of the list that depends only on the text. */
const pick = <T>(list: T[], text: string) => list[Math.floor(hashRandom(text) * list.length)]
/** Another item of the list, other than `current`. */
const another = <T>(list: T[], current: T, text: string) =>
  pick(
    list.filter((item) => item !== current),
    text,
  )

type Sex = 'F' | 'M'

/**
 * Lorelei's short and long hairs, measured by how far down the drawing goes (in a 980 frame): the short ones stop above
 * the chin (up to 674), the long ones go below it (from 735 on). The short ones go to M; the long ones, to F.
 */
const SHORT_HAIR = [1, 2, 3, 4, 6, 7, 8, 9, 12, 22, 25, 26, 27, 28, 34, 36, 39, 43, 47].map((n) => `variant${String(n).padStart(2, '0')}`)
const hairsForSex = (sex?: Sex) =>
  sex === 'M' ? SHORT_HAIR : sex === 'F' ? HAIR_STYLES.default.filter((hair) => !SHORT_HAIR.includes(hair)) : HAIR_STYLES.default

/**
 * The person in the photo: the group and the sex. The group's registrations with the first one's sex are the same
 * person (the same face); one of another sex is another image, matching the declared sex.
 */
const personSeed = (caseId: string, sex?: Sex) => (sex ? `${caseId}-${sex}` : caseId)

/**
 * The hair and glasses of a registration in a duplicate case, with the hair matching the sex. From the second
 * registration on, with the first one's sex, only one of the two changes: another hair, or the glasses (whoever had
 * none gets some; whoever had them takes them off or swaps them). With another sex, it is another person's look. With
 * the same name as the first (`sameName`), it is the same person registered again: the face stays the same, unchanged.
 */
export function registrationLook(caseId: string, registrationId: string, position: number, sex?: Sex, firstSex?: Sex, sameName = false) {
  const seed = personSeed(caseId, sex)
  const hairs = hairsForSex(sex)
  const hair = pick(hairs, `hair-${seed}`)
  // A third of the people start with glasses.
  const glasses = hashRandom(`has-glasses-${seed}`) < 0.33 ? pick(GLASSES.default, `glasses-${seed}`) : undefined
  if (position === 0 || sex !== firstSex || sameName) return { hair, glasses }
  if (hashRandom(`change-${registrationId}`) < 0.5) return { hair: another(hairs, hair, `hair-${registrationId}`), glasses }
  if (!glasses) return { hair, glasses: pick(GLASSES.default, `glasses-${registrationId}`) }
  return {
    hair,
    glasses: hashRandom(`strip-${registrationId}`) < 0.5 ? undefined : another(GLASSES.default, glasses, `glasses-${registrationId}`),
  }
}

/**
 * The photo (an illustration, DiceBear "lorelei", CC0) of a registration in a duplicate case, as a data URI. The face
 * comes from the person (the group and the sex): the same in registrations of the same sex, another in one whose sex
 * differs from the first. The hair and glasses come from `registrationLook` (the first one's when the name is the
 * same); beards only for M, earrings and hair accessories only for F. Never a photo of a real person.
 */
export function registrationPhoto(caseId: string, registrationId: string, position: number, sex?: Sex, firstSex?: Sex, sameName = false) {
  const { hair, glasses } = registrationLook(caseId, registrationId, position, sex, firstSex, sameName)
  return createAvatar(lorelei, {
    // The person's seed keeps the rest of the face: fixing the hair and glasses does not change the drawing sequence.
    seed: personSeed(caseId, sex),
    hair: [hair],
    glasses: glasses ? [glasses] : undefined,
    glassesProbability: glasses ? 100 : 0,
    ...(sex === 'F' && { beardProbability: 0 }),
    ...(sex === 'M' && { earringsProbability: 0, hairAccessoriesProbability: 0 }),
    backgroundColor: [pick(BACKGROUNDS, `background-${registrationId}`)],
  } as Parameters<typeof createAvatar<typeof lorelei>>[1]).toDataUri()
}
