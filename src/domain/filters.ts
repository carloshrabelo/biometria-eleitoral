import type { FilterOptions, AppliedFilters, LayerId } from './types'

/** The filters' initial values, from the panel configuration. */
export const initialFilters = (filters: FilterOptions): AppliedFilters => ({
  face: [filters.faceScore.min, filters.faceScore.max],
  fingerprints: [filters.fingerprintScore.min, filters.fingerprintScore.max],
  fingerprintCount: filters.fingerprintCount.value,
  failures: [],
})

type Averages = { faceAverage: number; fingerprintAverage: number; fingerprintsAbove: number }

/**
 * Passes the filters: the face average and the fingerprint average within the ranges and, on average, at least the
 * requested number of fingerprints above the threshold.
 */
export function passesFilters(
  { faceAverage, fingerprintAverage, fingerprintsAbove }: Averages,
  filters: Pick<AppliedFilters, 'face' | 'fingerprints' | 'fingerprintCount'>,
) {
  const within = (value: number, [min, max]: [number, number]) => value >= min && value <= max
  return (
    within(faceAverage, filters.face) && within(fingerprintAverage, filters.fingerprints) && fingerprintsAbove >= filters.fingerprintCount
  )
}

/** The layers that exist only at the lowest drill-down level (the state), in legend and map. Offices: all. */
const LOWER_LEVEL_ONLY: readonly LayerId[] = ['face-or-fingerprint']

/** Does the layer show at the level? The lower-level ones only in the state; the others at every level. */
export const layerAtLevel = (id: LayerId, lowerLevel: boolean) => lowerLevel || !LOWER_LEVEL_ONLY.includes(id)

/** How many filters are away from their initial value (the badge of the Filtros tab). */
export const activeFilterCount = (applied: AppliedFilters, defaults: AppliedFilters) =>
  [
    applied.face.join() !== defaults.face.join(),
    applied.fingerprints.join() !== defaults.fingerprints.join(),
    applied.fingerprintCount !== defaults.fingerprintCount,
    applied.failures.length > 0,
  ].filter(Boolean).length
