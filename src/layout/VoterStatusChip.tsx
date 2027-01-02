import { useTranslation } from 'react-i18next'
import type { VoterStatus } from '../data/schema'
import { Chip } from '../puniui/components/ui/chip'

/** The colour of each status; the name is t('common:voterStatus.<status>'). */
const STATUS_COLORS: Record<VoterStatus, string> = {
  REGULAR: 'bg-success text-success-foreground',
  CANCELED: 'bg-destructive text-destructive-foreground',
  SUSPENDED: 'bg-warning text-warning-foreground',
  RELEASED: 'bg-info text-info-foreground',
  NOT_RELEASED: 'bg-warning text-warning-foreground',
}

/** The status of a registration. */
export function VoterStatusChip({ status }: { status: VoterStatus }) {
  const { t } = useTranslation()
  const known = status in STATUS_COLORS
  const label = known ? t(`voterStatus.${status}`) : status
  const color = known ? STATUS_COLORS[status] : STATUS_COLORS.REGULAR
  return (
    // The PuniUI component passes no data-* to the DOM: a wrapper that adds no box carries the component's name.
    <span data-component="VoterStatusChip" className="contents">
      <Chip size="small" colorClassName={color}>
        {label}
      </Chip>
    </span>
  )
}
