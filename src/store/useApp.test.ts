import { beforeEach, describe, expect, it } from 'vitest'
import { COUNTRY, enter, REGIONS, type Office } from '../map/drillDown'
import { layerTitle } from '../domain/displays'
import { panelData } from '../mocks/panelData'
import { useApp } from './useApp'

const office: Office = {
  kind: 'office',
  id: '52-1',
  name: '1ª Zona Eleitoral (Goiânia)',
  number: 1,
  municipalityId: '5208707',
  stateId: '52',
  faceAverage: 80,
  fingerprintAverage: 70,
  duplicates: 0,
  pluralities: 0,
  fingerprintsAbove: 5,
}

describe('useApp', () => {
  beforeEach(() => {
    localStorage.clear()
    useApp.setState({ level: COUNTRY, selected: undefined, office: undefined, tab: 'base', panelOpen: false })
  })

  it('opens the panel on the requested tab from anywhere, and clicking the open tab collapses it', () => {
    useApp.getState().openTab('dashboard')
    expect(useApp.getState()).toMatchObject({ tab: 'dashboard', panelOpen: true })
    useApp.getState().toggleTab('dashboard')
    expect(useApp.getState().panelOpen).toBe(false)
  })

  it('analyzing an office closes the popup and opens the Análise tab with it', () => {
    useApp.getState().selectArea({ area: REGIONS[0] })
    useApp.getState().analyzeOffice(office)
    expect(useApp.getState()).toMatchObject({ office, selected: undefined, tab: 'analysis', panelOpen: true })
  })

  it('navigating changes the level, closes the popup and is kept in localStorage', () => {
    const region = enter(REGIONS[0])
    useApp.getState().selectArea({ area: REGIONS[0] })
    useApp.getState().navigate(region)
    expect(useApp.getState()).toMatchObject({ level: region, selected: undefined })
    expect(JSON.parse(localStorage.getItem('biometria-eleitoral:map') ?? '{}').state.level).toEqual(region)
  })

  it('closing the Análise (collapsing or switching tabs) forgets the office, and it comes back blank', () => {
    useApp.getState().analyzeOffice(office)
    useApp.getState().toggleTab('analysis')
    expect(useApp.getState()).toMatchObject({ panelOpen: false, office: undefined })
    useApp.getState().analyzeOffice(office)
    useApp.getState().openTab('legend')
    expect(useApp.getState()).toMatchObject({ tab: 'legend', office: undefined })
  })

  it('starts with Top 10 first and off, Ocorrências on (as points), Recadastro (Face e Digital) on, the offices off', () => {
    const visible = panelData.layers.filter((layer) => layer.visible).map((layer) => layer.id)
    expect(visible).toEqual(['occurrences', 'face-and-fingerprint'])
    expect(panelData.layers[0]).toMatchObject({ id: 'top-pluralities', visible: false, display: 'points' })
    expect(panelData.layers[1]).toMatchObject({ id: 'occurrences', display: 'points' })
    expect(layerTitle(panelData.layers[1].id)).toBe('Ocorrências')
    expect(panelData.layers.find((layer) => layer.id === 'offices')?.display).toBeUndefined()
  })

  it('layers saved before version 2 give way to the new defaults; later ones are kept', async () => {
    const save = (version: number) =>
      localStorage.setItem(
        'biometria-eleitoral:map',
        JSON.stringify({ state: { layers: [{ id: 'offices', visible: true, opacity: 40 }] }, version }),
      )
    const offices = () => useApp.getState().layers.find((layer) => layer.id === 'offices')

    save(1)
    await useApp.persist.rehydrate()
    expect(offices()).toMatchObject({ visible: false, opacity: 100 })

    save(2)
    await useApp.persist.rehydrate()
    expect(offices()).toMatchObject({ visible: true, opacity: 40 })
  })
})
