import { useTranslation } from 'react-i18next'
import { Chip } from '../puniui/components/ui/chip'
import { reviewLabel, type ReviewStatus } from '../store/useReviews'

const COLORS: Record<ReviewStatus, string> = {
  pending: 'bg-muted text-foreground',
  confirmed: 'bg-destructive text-destructive-foreground',
  systemError: 'bg-info text-info-foreground',
  dismissed: 'bg-success text-success-foreground',
}

/** Where a case's review stands. */
export function ReviewChip({ status }: { status: ReviewStatus }) {
  useTranslation()
  return (
    <span data-component="ReviewChip" data-status={status} className="inline-flex">
      <Chip size="small" colorClassName={COLORS[status]}>
        {reviewLabel(status)}
      </Chip>
    </span>
  )
}
