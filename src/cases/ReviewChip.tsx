import { Chip } from '../puniui/components/ui/chip'
import { REVIEW_STATUSES, type ReviewStatus } from '../store/useReviews'

const COLORS: Record<ReviewStatus, string> = {
  pending: 'bg-muted text-foreground',
  confirmed: 'bg-destructive text-destructive-foreground',
  systemError: 'bg-info text-info-foreground',
  dismissed: 'bg-success text-success-foreground',
}

/** Where a case's review stands. */
export function ReviewChip({ status }: { status: ReviewStatus }) {
  return (
    <span data-component="ReviewChip" data-status={status} className="inline-flex">
      <Chip size="small" colorClassName={COLORS[status]}>
        {REVIEW_STATUSES[status]}
      </Chip>
    </span>
  )
}
