import { FAILURES, type FailureKind } from '../domain/cases'
import { Select } from '../puniui/components/ui/select'

/** The colour of each failure's dot: the same as its chip and card border. */
const DOTS: Record<FailureKind, string> = { fraud: 'bg-destructive', reenrollment: 'bg-warning', system: 'bg-info' }
/** From the most serious failure to the least. */
const ORDER: FailureKind[] = ['fraud', 'reenrollment', 'system']

const OPTIONS = ORDER.map((failure) => ({
  value: failure,
  label: FAILURES[failure].label,
  icon: <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${DOTS[failure]}`} />,
}))

/** The failures to see, as tags in the field; none chosen means every failure. */
export function FailureSelect({ value, onChange }: { value: readonly FailureKind[]; onChange: (value: FailureKind[]) => void }) {
  return (
    <Select
      multiple
      label="Falhas"
      placeholder="Todas"
      options={OPTIONS}
      value={value}
      // Kept in order of seriousness, whatever the order of the picks.
      onChange={(chosen) => onChange(ORDER.filter((failure) => chosen.includes(failure)))}
      fullWidth
    />
  )
}
