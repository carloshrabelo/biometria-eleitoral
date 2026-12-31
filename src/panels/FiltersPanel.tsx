import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { initialFilters } from '../domain/filters'
import type { FilterOptions, AppliedFilters } from '../domain/types'
import { FailureSelect } from '../layout/FailureSelect'
import { Button } from '../puniui/components/ui/button'
import { Slider } from '../puniui/components/ui/slider'

type Props = { filters: FilterOptions; applied: AppliedFilters; onApply: (filters: AppliedFilters) => void }

/**
 * The filters: the failures of the cases, the face and fingerprint score ranges and how many fingerprints count. Once
 * applied they hold on the map, the legend, the Dashboard, the Análise and the Casos page.
 */
export function FiltersPanel({ filters, applied, onApply }: Props) {
  const { t } = useTranslation('map')
  const defaults = initialFilters(filters)
  const [values, setValues] = useState(applied)
  const pending = JSON.stringify(values) !== JSON.stringify(applied)

  return (
    <form
      data-component="FiltersPanel"
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        onApply(values)
      }}
    >
      <FailureSelect value={values.failures} onChange={(failures) => setValues({ ...values, failures })} />
      <Slider
        label={t('filters.faceScore')}
        min={filters.faceScore.limits.min}
        max={filters.faceScore.limits.max}
        value={values.face}
        onChange={(face: [number, number]) => setValues({ ...values, face })}
        thumbLabels={[t('filters.minimum'), t('filters.maximum')]}
      />
      <Slider
        label={t('filters.fingerprintScore')}
        min={filters.fingerprintScore.limits.min}
        max={filters.fingerprintScore.limits.max}
        value={values.fingerprints}
        onChange={(fingerprints: [number, number]) => setValues({ ...values, fingerprints })}
        thumbLabels={[t('filters.minimum'), t('filters.maximum')]}
      />
      <Slider
        label={t('filters.fingerprintCount')}
        min={filters.fingerprintCount.limits.min}
        max={filters.fingerprintCount.limits.max}
        value={values.fingerprintCount}
        onChange={(fingerprintCount: number) => setValues({ ...values, fingerprintCount })}
        marks
      />
      {/* Aplicar on the right; Limpar todos on the left. */}
      <div className="flex gap-2">
        {/* Limpar applies right away: it goes back to the initial values and fetches the data again. */}
        <Button
          variant="ghost"
          onClick={() => {
            setValues(defaults)
            onApply(defaults)
          }}
        >
          {t('filters.clear')}
        </Button>
        <Button type="submit" disabled={!pending} className="ml-auto">
          {t('filters.apply')}
        </Button>
      </div>
      <output className="text-sm text-muted-foreground">{pending ? t('filters.pending') : t('filters.applied')}</output>
    </form>
  )
}
