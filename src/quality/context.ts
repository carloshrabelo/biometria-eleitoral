import { useOutletContext } from 'react-router'
import type { QualityRecord } from '../data/qualityRecords'

/** The Qualidade pages' filters, in the layout: the region and the state ('' for all). */
export type QualityFilters = { region: string; state: string }

/** What the Qualidade layout gives its pages: every record, those passing the filters, and the filters. */
export type QualityContext = {
  /** Every registration (undefined while loading). */
  data: QualityRecord[] | undefined
  /** Those of the chosen region and state. */
  records: QualityRecord[]
  loading: boolean
  filters: QualityFilters
}

/** The Qualidade layout's data, in one of its pages. */
export const useQuality = () => useOutletContext<QualityContext>()
