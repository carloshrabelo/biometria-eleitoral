import type { VoterStatus } from '../data/schema'
import { Chip } from '../puniui/components/ui/chip'

const STATUS: Record<VoterStatus, { label: string; color: string }> = {
  REGULAR: { label: 'Regular', color: 'bg-success text-success-foreground' },
  CANCELED: { label: 'Cancelado', color: 'bg-destructive text-destructive-foreground' },
  SUSPENDED: { label: 'Suspenso', color: 'bg-warning text-warning-foreground' },
  RELEASED: { label: 'Liberado', color: 'bg-info text-info-foreground' },
  NOT_RELEASED: { label: 'Não liberado', color: 'bg-warning text-warning-foreground' },
}

/** The status of a registration. */
export function VoterStatusChip({ status }: { status: VoterStatus }) {
  const { label, color } = STATUS[status] ?? { label: status, color: STATUS.REGULAR.color }
  return (
    <Chip size="small" colorClassName={color}>
      {label}
    </Chip>
  )
}
