import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReportRow } from '../data/schema'
import { officeItems } from '../domain/displays'
import { layerAtLevel } from '../domain/filters'
import { occurrenceItems, topItems } from '../domain/duplicates'
import { isReenrollmentLayer, layerItems, buildNsdp, totalsFromGroups } from '../domain/reenrollment'
import type { PanelData } from '../domain/types'
import { placeName } from '../i18n/places'
import type { PanelId } from '../layout/panels'
import { useLevelReport, useOffices } from '../api/hooks'
import { Spinner } from '../puniui/components/ui/spinner'
import { useApp } from '../store/useApp'
import { AnalysisPanel } from './AnalysisPanel'
import { BaseMapPanel } from './BaseMapPanel'
import { DashboardPanel } from './DashboardPanel'
import { LegendPanel } from './LegendPanel'

/** Each tab's content. What changes the map (base map, layers, filters, office) goes through the store. */
export function PanelContent({ panel, data }: { panel: PanelId; data: PanelData }) {
  // The legend items and the Dashboard rows are texts computed here: a new language renders them again.
  const { t } = useTranslation('map')
  const baseMap = useApp((state) => state.baseMap)
  const layers = useApp((state) => state.layers)
  const level = useApp((state) => state.level)
  const changeBaseMap = useApp((state) => state.changeBaseMap)
  const changeLayer = useApp((state) => state.changeLayer)
  const fitLayer = useApp((state) => state.fitLayer)
  const lowerLevel = level.kind === 'state'
  // The current level's numbers, from its consolidated report: the nsdp (in the upper levels, one item per area below;
  // in a state, the state's own) and the totals. Zeroed while the report downloads.
  const { data: report, loading } = useLevelReport(level)
  // Each zone's municipality: in a state, the Ocorrências shapes are the municipalities.
  const { data: offices } = useOffices()
  const officeById = useMemo(() => new Map((offices ?? []).map(({ office }) => [office.id, office])), [offices])
  const municipalityOf = useMemo(() => (zoneId: string) => officeById.get(zoneId)?.municipalityId, [officeById])
  // A Dashboard row's name: the zone's (in a state), the region's (in the country) or the state's.
  const areaName = (row: ReportRow) => {
    const office = officeById.get(row.id)
    return placeName(office ?? { kind: report?.level === 'country' ? 'region' : undefined, id: row.id, name: row.name })
  }
  const nsdp = useMemo(
    () =>
      buildNsdp(
        report ? (lowerLevel ? [report.total] : report.rows).map(({ id, reenrollment }) => ({ key: id, groups: reenrollment })) : [],
      ),
    [report, lowerLevel],
  )
  const totals = useMemo(
    () => totalsFromGroups(report?.total.reenrollment ?? { faceOnly: 0, fingerprintOnly: 0, both: 0, none: 0 }),
    [report],
  )

  // While the level's report (with the filters) is fetched: the notice on top and the previous numbers, dimmed.
  const withLoading = (content: ReactNode) => (
    <div data-part="report" aria-busy={loading} className="flex flex-col gap-3">
      {loading && (
        <div data-part="loading" className="text-sm text-muted-foreground">
          <Spinner size="small" label={t('panel.loading')} />
        </div>
      )}
      <div className={loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}>{content}</div>
    </div>
  )

  const shown = (() => {
    switch (panel) {
      case 'base':
        return <BaseMapPanel baseMaps={data.baseMaps} chosen={baseMap} onChange={changeBaseMap} />
      case 'legend': {
        // The offices only exist at the lowest drill-down level: only there does the legend show them.
        const visible = layers
          .filter(({ id }) => layerAtLevel(id, lowerLevel))
          .map((layer) => {
            if (isReenrollmentLayer(layer.id)) return { ...layer, items: layerItems(layer.id, nsdp, lowerLevel) }
            if (layer.id === 'occurrences')
              return { ...layer, items: occurrenceItems(layer.display ?? 'points', report, lowerLevel, municipalityOf, layer.kinds) }
            if (layer.id === 'top-pluralities') return { ...layer, items: topItems(layer.display) }
            // The offices: a single item.
            return { ...layer, items: officeItems() }
          })
        return withLoading(<LegendPanel layers={visible} onLayerChange={changeLayer} totals={totals} onFitLayer={fitLayer} />)
      }
      case 'analysis':
        return <AnalysisPanel />
      case 'dashboard':
        return withLoading(<DashboardPanel totals={totals} report={report} areaName={areaName} />)
    }
  })()
  // A wrapper that adds no box: each panel has its own data-component inside.
  return (
    <div data-component="PanelContent" data-panel={panel} className="contents">
      {shown}
    </div>
  )
}
