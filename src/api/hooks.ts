import type { Level } from '../map/drillDown'
import { useApp } from '../store/useApp'
import {
  fetchCase,
  fetchCaseSummaries,
  fetchFingerMatches,
  fetchLevelReport,
  fetchOffices,
  fetchQualityRecords,
  fetchZoneCases,
  fetchZoneQuality,
} from './backend'
import { reportPath } from './database'
import { useRequest } from './useRequest'

// The data hooks: each one makes the request to the (simulated) backend with the store's applied filters, and fetches
// again whenever they change. They return `data`, `loading` and `error`.

const useMapFilters = () => useApp((state) => state.filters)

/** The offices that pass the filters (the map, the drill-down bar and the Análise). */
export function useOffices() {
  const filters = useMapFilters()
  return useRequest(`offices?${JSON.stringify(filters)}`, (signal) => fetchOffices(filters, signal))
}

/** The level's report with the filters: the legend, the layers, the popup and the Dashboard. */
export function useLevelReport(level: Level) {
  const filters = useMapFilters()
  return useRequest(`${reportPath(level)}?${JSON.stringify(filters)}`, (signal) => fetchLevelReport(level, filters, signal))
}

/** The zone's occurrence groups (the Análise); without a zone, nothing is fetched. */
export function useZoneCases(zoneId: string | undefined) {
  const filters = useMapFilters()
  return useRequest(zoneId && `cases/${zoneId}?${JSON.stringify(filters)}`, (signal) => fetchZoneCases(zoneId!, filters, signal))
}

/** Every case, the most urgent first (the Resumo, Casos and Ranking pages, which filter on their own). */
export function useCaseSummaries() {
  return useRequest('cases', (signal) => fetchCaseSummaries(signal))
}

/** Every registration with its collection quality (the Qualidade module, which filters on its own). */
export function useQualityRecords() {
  return useRequest('quality', (signal) => fetchQualityRecords(signal))
}

/** Every registration compared with the first of its case, finger by finger (the Dedos page, which filters on its own). */
export function useFingerMatches() {
  return useRequest('matches', (signal) => fetchFingerMatches(signal))
}

/** Every electoral zone with its re-enrollment groups (the Exceções page, which filters on its own). */
export function useZoneQuality() {
  return useRequest('quality/zones', (signal) => fetchZoneQuality(signal))
}

/** One case, with its registrations in full and its zone; without an id, nothing is fetched. */
export function useCase(id: string | undefined) {
  return useRequest(id && `cases/${id}`, (signal) => fetchCase(id!, signal))
}
