import { describe, expect, it } from 'vitest'
import { COUNTRY, enter, childAreas, REGIONS, goUp, breadcrumb, STATES } from './drillDown'

const centralWest = REGIONS.find(({ name }) => name === 'Centro-Oeste')!
const goias = STATES.find(({ abbr }) => abbr === 'GO')!

describe('drill down', () => {
  it('has the 5 IBGE regions and 27 states', () => {
    expect(REGIONS).toHaveLength(5)
    expect(STATES).toHaveLength(27)
  })

  it('opens from the country to the region and from the region to the state', () => {
    expect(childAreas(COUNTRY)).toEqual(REGIONS)
    const region = enter(centralWest)
    expect(childAreas(region).map(({ abbr }) => abbr)).toEqual(['DF', 'GO', 'MT', 'MS'])
    expect(enter(goias)).toEqual({ kind: 'state', region: centralWest, state: goias })
    expect(childAreas(enter(goias))).toEqual([])
  })

  it('builds the breadcrumb trail and goes up one level', () => {
    const level = enter(goias)
    expect(breadcrumb(level).map(({ label }) => label)).toEqual(['Brasil', 'Centro-Oeste', 'Goiás'])
    expect(goUp(level)).toEqual(enter(centralWest))
    expect(goUp(goUp(level))).toEqual(COUNTRY)
    expect(goUp(COUNTRY)).toEqual(COUNTRY)
  })
})
