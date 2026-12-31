import { useEffect, useState } from 'react'
import { useCase } from '../api/hooks'
import { activeFilterCount, initialFilters } from '../domain/filters'
import { DrillDownBar } from '../layout/DrillDownBar'
import { SidePanel } from '../layout/SidePanel'
import { clearMapAction, pendingMapAction } from '../map/mapAction'
import { MapView } from '../map/MapView'
import { panelData } from '../mocks/panelData'
import { FiltersPanel } from '../panels/FiltersPanel'
import { PanelContent } from '../panels/PanelContent'
import { useApp } from '../store/useApp'
import { useTranslation } from 'react-i18next'

/**
 * Runs the action another page left for the map (src/map/mapAction.ts), then removes it: "Ver no mapa" on a case
 * fetches the case and opens the Análise on it, at the level of its state.
 */
function useMapAction() {
  const [action] = useState(pendingMapAction)
  const { data } = useCase(action?.type === 'openCase' ? action.caseId : undefined)
  const openCase = useApp((store) => store.openCase)
  useEffect(() => {
    if (!action || data === undefined) return
    if (data) openCase(data.zone, data.case.id)
    clearMapAction()
  }, [action, data, openCase])
}

/**
 * The map page: the drill-down bar, the map (IBGE regions, states and municipalities, with the area popup) and the
 * side panel in tabs (which collapses like a drawer). The state lives in the store (src/store/useApp.ts), kept in
 * localStorage: the drill-down level and the breadcrumb come back on the next visit, not from the URL.
 */
export function MapPage() {
  const { t } = useTranslation()
  useMapAction()
  const tab = useApp((state) => state.tab)
  const panelOpen = useApp((state) => state.panelOpen)
  const changeTab = useApp((state) => state.changeTab)
  const openPanel = useApp((state) => state.openPanel)
  const filters = useApp((state) => state.filters)
  const filtersOpen = useApp((state) => state.filtersOpen)
  const openFilters = useApp((state) => state.openFilters)
  const applyFilters = useApp((state) => state.applyFilters)
  const activeFilters = activeFilterCount(filters, initialFilters(panelData.filters))

  return (
    // The page does not scroll: only the panel and the map, each in its own space.
    <div data-component="MapPage" className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <DrillDownBar />
      <main data-part="main" className="relative flex min-h-0 flex-1">
        <MapView />
        <SidePanel
          active={tab}
          open={panelOpen}
          onActiveChange={changeTab}
          onOpenChange={openPanel}
          filters={{
            open: filtersOpen,
            onOpenChange: openFilters,
            count: activeFilters,
            countLabel: t('panels.filtersApplied', { count: activeFilters }),
            content: <FiltersPanel filters={panelData.filters} applied={filters} onApply={applyFilters} />,
          }}
        >
          <PanelContent panel={tab} data={panelData} />
        </SidePanel>
      </main>
    </div>
  )
}
