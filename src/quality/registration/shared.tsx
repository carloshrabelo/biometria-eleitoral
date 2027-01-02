import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { QualityRecord } from '../../data/qualityRecords'
import { type QualityVerdict, qualityVerdictLabel } from '../../domain/biometrics'
import { currentLocale } from '../../i18n'
import { maskVoterId } from '../../lib/format'
import { cn } from '../../puniui/lib/utils'
import { VERDICT_TONE } from '../CollectionCard'

/** An ISO date in the current language's format (UTC, so the day does not shift). */
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(currentLocale(), { timeZone: 'UTC' })

/** The collection's verdict as a chip: its name (never the colour alone). */
export function VerdictChip({ verdict, className }: { verdict: QualityVerdict; className?: string }) {
  useTranslation()
  return (
    <span
      data-component="VerdictChip"
      data-verdict={verdict}
      className={cn('inline-block rounded-full px-2 py-0.5 text-xs font-bold', VERDICT_TONE[verdict], className)}
    >
      {qualityVerdictLabel(verdict)}
    </span>
  )
}

/** A registration in a short list: its name (a link to its detail), masked voter ID, zone, verdict and collection date. */
export function RegistrationItem({ record, search, note }: { record: QualityRecord; search?: string; note?: string }) {
  const { t } = useTranslation(['registration', 'common'])
  return (
    <li
      data-component="RegistrationItem"
      data-id={record.id}
      className="flex flex-col gap-1 border-b border-border px-1 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={{ pathname: `/qualidade/inscricao/${record.id}`, search }}
          className="truncate font-bold text-primary-ink underline-offset-2 hover:underline"
        >
          {record.name}
        </Link>
        <span className="text-xs text-muted-foreground">
          <span className="tabular-nums">{t('search.voterId', { voterId: maskVoterId(record.voterId) })}</span> ·{' '}
          {t('common:zoneOfMunicipality', { number: record.zoneNumber, municipality: record.municipality })}/{record.stateAbbr}
          {note && <> · {note}</>}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <VerdictChip verdict={record.verdict} />
        <span className="tabular-nums">{t('search.collectedOn', { date: formatDate(record.collectedAt) })}</span>
      </div>
    </li>
  )
}
