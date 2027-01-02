import { useTranslation } from 'react-i18next'
import { type FailureKind, failureLabel } from '../domain/cases'
import { Select } from '../puniui/components/ui/select'

/** The colour of each failure's dot: the same as its chip and card border. */
const DOTS: Record<FailureKind, string> = { fraud: 'bg-destructive', reenrollment: 'bg-warning', system: 'bg-info' }
/** From the most serious failure to the least. */
const ORDER: FailureKind[] = ['fraud', 'reenrollment', 'system']

/** The failures to see, as tags in the field; none chosen means every failure. */
export function FailureSelect({ value, onChange }: { value: readonly FailureKind[]; onChange: (value: FailureKind[]) => void }) {
  const { t } = useTranslation()
  const options = ORDER.map((failure) => ({
    value: failure,
    label: failureLabel(failure),
    icon: <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${DOTS[failure]}`} />,
  }))
  return (
    // The PuniUI component passes no data-* to the DOM: a wrapper that adds no box carries the component's name.
    <div data-component="FailureSelect" className="contents">
      <Select
        multiple
        label={t('failures.label')}
        placeholder={t('failures.all')}
        options={options}
        value={value}
        // Kept in order of seriousness, whatever the order of the picks.
        onChange={(chosen) => onChange(ORDER.filter((failure) => chosen.includes(failure)))}
        fullWidth
      />
    </div>
  )
}
