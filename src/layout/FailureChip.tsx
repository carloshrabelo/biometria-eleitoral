import { useTranslation } from 'react-i18next'
import { type CaseOutcome, type FailureKind, outcomeLabel, priorityLevel } from '../domain/cases'
import { Chip } from '../puniui/components/ui/chip'

/** The colours of each failure: fraud in red, re-enrollment in amber, a system copy in blue. */
const FAILURE_COLORS: Record<FailureKind, string> = {
  fraud: 'bg-destructive text-destructive-foreground',
  reenrollment: 'bg-warning text-warning-foreground',
  system: 'bg-info text-info-foreground',
}

/** The chip of a failure (src/domain/cases.ts), or of a case left with only false matches (neutral). */
export function FailureChip({ failure, size = 'small' }: { failure: CaseOutcome; size?: 'small' | 'medium' }) {
  useTranslation()
  return (
    <span data-component="FailureChip" data-failure={failure} className="inline-flex">
      <Chip size={size} colorClassName={failure === 'falseMatch' ? 'bg-muted text-foreground' : FAILURE_COLORS[failure]}>
        {outcomeLabel(failure)}
      </Chip>
    </span>
  )
}

/** The case's priority band, as text: "Prioridade alta". */
export function PriorityLabel({ priority }: { priority: number }) {
  const { t } = useTranslation()
  const level = priorityLevel(priority)
  return (
    <span data-component="PriorityLabel" data-level={level} className={level === 'high' ? 'font-bold text-destructive-ink' : undefined}>
      {t(`priority.of.${level}`)}
    </span>
  )
}
