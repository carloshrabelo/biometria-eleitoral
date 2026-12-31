import { describe, expect, it } from 'vitest'
import { registrationLook, registrationPhoto } from './avatar'

describe('registrationLook', () => {
  it('in the duplicates only the hair or only the glasses change', () => {
    for (let n = 0; n < 50; n++) {
      const currentCase = `case-${n}`
      const base = registrationLook(currentCase, `${currentCase}-1`, 0)
      for (let position = 1; position < 4; position++) {
        const duplicate = registrationLook(currentCase, `${currentCase}-${position + 1}`, position)
        const changed = [duplicate.hair !== base.hair, duplicate.glasses !== base.glasses]
        expect(changed.filter(Boolean)).toHaveLength(1)
      }
    }
  })

  it('with the same name as the first, the face stays the same', () => {
    for (let n = 0; n < 50; n++) {
      const currentCase = `case-${n}`
      const base = registrationLook(currentCase, `${currentCase}-1`, 0, 'F', 'F')
      expect(registrationLook(currentCase, `${currentCase}-2`, 1, 'F', 'F', true)).toEqual(base)
    }
  })
})

describe('registrationPhoto', () => {
  it('is an SVG, always the same for the same registration', () => {
    const photo = registrationPhoto('caso-1', 'caso-1-2', 1)
    expect(photo).toMatch(/^data:image\/svg\+xml/)
    expect(registrationPhoto('caso-1', 'caso-1-2', 1)).toBe(photo)
  })
})

describe("the registration's sex", () => {
  it('picks a matching hair: short for M, long for F', () => {
    const shortHairs = new Set(Array.from({ length: 50 }, (_, n) => registrationLook(`c${n}`, `c${n}-1`, 0, 'M').hair))
    const longHairs = new Set(Array.from({ length: 50 }, (_, n) => registrationLook(`c${n}`, `c${n}-1`, 0, 'F').hair))
    expect([...shortHairs].some((hair) => longHairs.has(hair))).toBe(false)
  })

  it("a sex other than the first one's is another image; the same sex, the same face", () => {
    const otherSex = registrationLook('caso-1', 'caso-1-2', 1, 'F', 'M')
    // With another sex, it is another person's initial look (not a variation of the first).
    expect(otherSex).toEqual(registrationLook('caso-1', 'caso-1-x', 0, 'F'))
    expect(registrationPhoto('caso-1', 'caso-1-2', 1, 'F', 'M')).not.toBe(registrationPhoto('caso-1', 'caso-1-2', 1, 'M', 'M'))
  })
})
