import { storageKey } from './storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { initialFilters } from '../domain/filters'
import type { LegendLayer, AppliedFilters, LayerId, BaseMapId } from '../domain/types'
import type { PanelId } from '../layout/panels'
import { COUNTRY, type Level, type Municipality, type Office, REGIONS, type Region, type State, STATES } from '../map/drillDown'
import { panelData } from '../mocks/panelData'
import type { Coordinate } from 'ol/coordinate'

/** A zone of the case open in Análise: its code, the order it first appears in the case, and its point. */
export type HighlightedZone = { id: string; order: number; coordinate: [number, number] }

/** The area with the popup open and where it points (the click; without one, a point inside the area). */
export type SelectedArea = { area: Region | State | Municipality; coordinate?: Coordinate }

type AppState = {
  /** The drill-down level: a navigation, kept in localStorage. */
  level: Level
  selected: SelectedArea | undefined
  /** The office in the Análise tab (clicking an office on the map opens the tab with it). */
  office: Office | undefined
  baseMap: BaseMapId
  layers: LegendLayer[]
  filters: AppliedFilters
  tab: PanelId
  panelOpen: boolean
  /** The filters drawer, the second level beside the panel. Not persisted. */
  filtersOpen: boolean
  /** A case to open in Análise as soon as its zone's cases arrive (a link to the case). Not persisted. */
  requestedCase: string | undefined
  /** The zones of the registrations of the case open in Análise, for the map layer. Not persisted. */
  highlightedZones: HighlightedZone[]
  /** The last request to frame a layer (the legend's button); `done` changes on every click. Not persisted. */
  framing: { id: LayerId; done: number } | undefined
}

type Actions = {
  /** Goes to a level and closes the popup; the level is kept in localStorage, not in the URL or the history. */
  navigate: (level: Level) => void
  selectArea: (selected: SelectedArea | undefined) => void
  /** Opens the panel on a tab, from anywhere in the app. */
  openTab: (tab: PanelId) => void
  /** The click on a tab: opens it or, if it is already the open one, collapses the panel. */
  toggleTab: (tab: PanelId) => void
  changeTab: (tab: PanelId) => void
  openPanel: (open: boolean) => void
  /** Shows the office in the Análise tab and opens the tab. */
  analyzeOffice: (office: Office) => void
  chooseOffice: (office: Office | undefined) => void
  changeBaseMap: (id: BaseMapId) => void
  changeLayer: (id: LayerId, change: Partial<Pick<LegendLayer, 'visible' | 'opacity' | 'display' | 'kinds'>>) => void
  applyFilters: (filters: AppliedFilters) => void
  openFilters: (open: boolean) => void
  highlightZones: (zones: HighlightedZone[]) => void
  /** Opens the Análise tab on a case of the zone (a link to the case). */
  openCase: (zone: Office, caseId: string) => void
  /** The user paged away from the requested case (or there is none): the Análise goes back to its own paging. */
  caseOpened: () => void
  /** Asks the map to frame the layer (the map does it). */
  fitLayer: (id: LayerId) => void
}

// On a phone the open panel covers the map: it starts collapsed, with only the tab buttons.
const isWideScreen = () => typeof matchMedia === 'function' && matchMedia('(min-width: 48rem)').matches

/**
 * Closing the Análise (the panel collapses on it, or another tab opens) forgets the chosen office and case: the next time
 * it opens, it starts blank.
 */
const leavingAnalysis = (state: Pick<AppState, 'tab' | 'panelOpen'>, tab: PanelId, open: boolean) =>
  state.tab === 'analysis' && state.panelOpen && (tab !== 'analysis' || !open) ? { office: undefined, requestedCase: undefined } : {}

/** The map's state, under its own key. */
const MAP_KEY = storageKey('map')

/** The app's state (Zustand): the drill down, the popup, the panel and what the panels change on the map. */
export const useApp = create<AppState & Actions>()(
  persist(
    (set, get) => ({
      level: COUNTRY,
      selected: undefined,
      office: undefined,
      baseMap: 'streets',
      layers: panelData.layers,
      filters: initialFilters(panelData.filters),
      tab: 'base',
      panelOpen: isWideScreen(),
      filtersOpen: false,
      framing: undefined,
      highlightedZones: [],
      requestedCase: undefined,

      navigate: (level) => set({ level, selected: undefined }),
      selectArea: (selected) => set({ selected }),
      openTab: (tab) => set({ tab, panelOpen: true, ...leavingAnalysis(get(), tab, true) }),
      toggleTab: (tab) =>
        tab === get().tab ? set({ panelOpen: !get().panelOpen, ...leavingAnalysis(get(), tab, !get().panelOpen) }) : get().openTab(tab),
      changeTab: (tab) => set({ tab, ...leavingAnalysis(get(), tab, get().panelOpen) }),
      openPanel: (panelOpen) => set({ panelOpen, ...leavingAnalysis(get(), get().tab, panelOpen) }),
      analyzeOffice: (office) => {
        set({ office, selected: undefined })
        get().openTab('analysis')
      },
      chooseOffice: (office) => set({ office, requestedCase: undefined }),
      changeBaseMap: (baseMap) => set({ baseMap }),
      changeLayer: (id, change) => set({ layers: get().layers.map((layer) => (layer.id === id ? { ...layer, ...change } : layer)) }),
      applyFilters: (filters) => set({ filters }),
      openFilters: (filtersOpen) => set({ filtersOpen }),
      highlightZones: (highlightedZones) => set({ highlightedZones }),
      openCase: (office, requestedCase) => {
        // The map goes to the case's state, where its zone shows.
        const officeState = STATES.find(({ id }) => id === office.stateId)
        const region = officeState && REGIONS.find(({ id }) => id === officeState.region)
        const level: Level = officeState && region ? { kind: 'state', region, state: officeState } : get().level
        set({ office, requestedCase, selected: undefined, level })
        get().openTab('analysis')
      },
      caseOpened: () => set({ requestedCase: undefined }),
      fitLayer: (id) => set({ framing: { id, done: (get().framing?.done ?? 0) + 1 } }),
    }),
    {
      name: MAP_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // In 2 the layers changed (Ocorrências first and on, with the displays; offices off): the saved ones give way.
      migrate: (stored, version) => {
        const saved = (stored ?? {}) as Partial<AppState>
        if (version >= 2) return saved
        const { layers: _layers, ...rest } = saved
        return rest
      },
      // The popup and whether the panel is open do not come back on reload. Of the layers, only what the user changes.
      partialize: ({ level, office, baseMap, layers, filters, tab }) => ({
        level,
        office,
        baseMap,
        layers: layers.map(({ id, visible, opacity, display, kinds }) => ({ id, visible, opacity, display, kinds })),
        filters,
        tab,
      }),
      // The layers always come from the configuration (new ones come in, removed ones go away), with the saved
      // visibility, opacity, display and kinds.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<AppState>
        const byId = new Map((saved.layers ?? []).map((layer) => [layer.id, layer]))
        return {
          ...current,
          ...saved,
          // Filters added later (the failures) start at their initial value.
          filters: { ...current.filters, ...saved.filters },
          layers: current.layers.map((layer) => {
            const kept = byId.get(layer.id)
            return kept
              ? {
                  ...layer,
                  visible: kept.visible,
                  opacity: kept.opacity,
                  display: layer.display && (kept.display ?? layer.display),
                  kinds: layer.kinds && {
                    duplicates: kept.kinds?.duplicates ?? layer.kinds.duplicates,
                    pluralities: kept.kinds?.pluralities ?? layer.kinds.pluralities,
                  },
                }
              : layer
          }),
        }
      },
    },
  ),
)
