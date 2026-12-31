import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCaseSummaries } from '../api/hooks'
import type { CaseSummary } from '../data/caseSummaries'
import { type FailureKind, outcomeLabel, priorityLabel, priorityLevel, reviewedCase } from '../domain/cases'
import { download, toCsv } from '../domain/csv'
import { FailureChip, PriorityLabel } from '../layout/FailureChip'
import { FailureSelect } from '../layout/FailureSelect'
import { usePageFilters } from '../store/usePageFilters'
import { STATES } from '../map/drillDown'
import { Button } from '../puniui/components/ui/button'
import { Pagination } from '../puniui/components/ui/pagination'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { TextField } from '../puniui/components/ui/text-field'
import { REVIEW_ORDER, reviewLabel, type ReviewStatus, statusOf, useReviews } from '../store/useReviews'
import { formatNumber } from '../lib/format'
import i18n from '../i18n'
import { officeName } from '../i18n/places'
import { ReviewChip } from './ReviewChip'
import { currentLanguage } from '../i18n'

const PAGE_SIZE = 25

/** The columns of the CSV, in order (their names in the current language). */
const CSV_COLUMNS = ['case', 'kind', 'failure', 'priority', 'points', 'state', 'zone', 'registrations', 'zones', 'status', 'note'] as const

type Filters = { search: string; state: string; failures: FailureKind[]; status: ReviewStatus | ''; spread: '' | 'several' }
const NO_FILTERS: Filters = { search: '', state: '', failures: [], status: '', spread: '' }

/** The case's zone in the current language. */
const zoneOf = (summary: Pick<CaseSummary, 'zoneNumber' | 'municipality'>) =>
  officeName({ number: summary.zoneNumber, municipality: summary.municipality })

const matches = (summary: CaseSummary, status: ReviewStatus, { search, state, spread, ...rest }: Filters) => {
  const text = search.trim().toLowerCase()
  return (
    (!state || summary.stateAbbr === state) &&
    (!rest.status || status === rest.status) &&
    (!spread || summary.zones > 1) &&
    (!text ||
      summary.id.toLowerCase().includes(text) ||
      summary.voterIds.some((id) => id.includes(text)) ||
      summary.names.some((name) => name.toLowerCase().includes(text)) ||
      // The zone in either language (zoneName is the Portuguese one), so the list does not depend on the current one.
      summary.zoneName.toLowerCase().includes(text) ||
      i18n
        .t('common:officeName', { number: summary.zoneNumber, municipality: summary.municipality, lng: 'en' })
        .toLowerCase()
        .includes(text))
  )
}

/**
 * The triage of the cases: every case, the most urgent first, with its failure, where it is and where its review
 * stands. Filters of its own (not the map's) narrow the list, and the list goes out as CSV.
 */
export function CasesPage() {
  const { t } = useTranslation('cases')
  const { data, loading } = useCaseSummaries()
  const reviews = useReviews((state) => state.reviews)
  // The page's own filters (not the map's), kept for the next visit.
  const [filters, setFilters] = usePageFilters('cases', NO_FILTERS)
  const [page, setPage] = useState(1)
  const change = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  const all = useMemo(() => data ?? [], [data])
  const falseMatches = useReviews((state) => state.falseMatches)
  // Each case after the triage (without its false matches), the most urgent first.
  const shown = useMemo(
    () =>
      all
        .filter((summary) => matches(summary, statusOf(reviews, summary.id), filters))
        .map((summary) => ({ ...summary, ...reviewedCase(summary.facts, falseMatches[summary.id]) }))
        // The failure after the triage: a case left with only false matches has none to filter by.
        .filter(({ failure }) => !filters.failures.length || filters.failures.some((chosen) => chosen === failure))
        .sort((a, b) => b.priority - a.priority),
    [all, reviews, filters, falseMatches],
  )
  const reviewed = all.filter(({ id }) => statusOf(reviews, id) !== 'pending').length
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const exportCsv = () =>
    download(
      t('list.fileName'),
      toCsv(
        CSV_COLUMNS.map((column) => t(`list.columns.${column}`)),
        shown.map((summary) => [
          summary.id,
          t(`kind.${summary.kind}`),
          outcomeLabel(summary.failure),
          priorityLabel(priorityLevel(summary.priority)),
          summary.priority,
          summary.stateAbbr,
          zoneOf(summary),
          summary.registrations,
          summary.zones,
          reviewLabel(statusOf(reviews, summary.id)),
          reviews[summary.id]?.note ?? '',
        ]),
        currentLanguage() === 'pt' ? ';' : ',',
      ),
    )

  return (
    <main data-component="CasesPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:p-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-2xl font-bold">{t('list.title')}</h1>
            <p data-part="progress" className="m-0 text-sm text-muted-foreground">
              {loading && !data
                ? t('list.loading')
                : t('list.progress', { reviewed: formatNumber(reviewed), total: formatNumber(all.length) })}
            </p>
          </div>
          <Button variant="secondary" startIcon={<DownloadSimpleIcon weight="bold" />} disabled={!shown.length} onClick={exportCsv}>
            {t('list.exportCsv')}
          </Button>
        </header>

        <section aria-label={t('list.filters.label')} data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label={t('list.filters.search')}
            placeholder={t('list.filters.searchPlaceholder')}
            value={filters.search}
            onChange={(event) => change({ search: event.target.value })}
            className="sm:col-span-2 lg:col-span-1"
          />
          <FailureSelect value={filters.failures} onChange={(failures) => change({ failures })} />
          <Select
            label={t('list.filters.state')}
            value={filters.state}
            onChange={(state) => change({ state })}
            options={[
              { value: '', label: t('list.filters.all') },
              ...STATES.map((state) => ({ value: state.abbr, label: state.abbr })).sort((a, b) => a.label.localeCompare(b.label)),
            ]}
          />
          <Select
            label={t('list.filters.status')}
            value={filters.status}
            onChange={(status) => change({ status })}
            options={[
              { value: '' as const, label: t('list.filters.all') },
              ...REVIEW_ORDER.map((value) => ({ value, label: reviewLabel(value) })),
            ]}
          />
          <Select
            label={t('list.filters.zones')}
            value={filters.spread}
            onChange={(spread) => change({ spread })}
            options={[
              { value: '' as const, label: t('list.filters.allCases') },
              { value: 'several' as const, label: t('list.filters.severalZones') },
            ]}
          />
        </section>

        <p aria-live="polite" className="m-0 text-sm text-muted-foreground">
          {data && t('list.count', { count: shown.length, formatted: formatNumber(shown.length) })}
        </p>

        {loading && !data ? (
          <div data-part="loading" className="flex flex-col gap-2" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : (
          <Table caption={t('list.caption')} size="small">
            <thead>
              <tr>
                <TableHeadCell>{t('list.columns.case')}</TableHeadCell>
                <TableHeadCell>{t('list.columns.failure')}</TableHeadCell>
                <TableHeadCell>{t('list.columns.priority')}</TableHeadCell>
                <TableHeadCell>{t('list.columns.zone')}</TableHeadCell>
                <TableHeadCell numeric>{t('list.columns.registrations')}</TableHeadCell>
                <TableHeadCell numeric>{t('list.columns.zones')}</TableHeadCell>
                <TableHeadCell>{t('list.columns.status')}</TableHeadCell>
              </tr>
            </thead>
            <tbody>
              {rows.map((summary) => (
                <tr key={summary.id}>
                  <TableCell>
                    <Link to={`/casos/${summary.id}`} className="font-mono text-primary-ink underline">
                      {summary.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <FailureChip failure={summary.failure} />
                  </TableCell>
                  <TableCell className="text-sm">
                    <PriorityLabel priority={summary.priority} />
                  </TableCell>
                  <TableCell className="text-sm">
                    {summary.stateAbbr} · {zoneOf(summary)}
                  </TableCell>
                  <TableCell numeric>{formatNumber(summary.registrations)}</TableCell>
                  <TableCell numeric>{formatNumber(summary.zones)}</TableCell>
                  <TableCell>
                    <ReviewChip status={statusOf(reviews, summary.id)} />
                  </TableCell>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    {t('list.empty')}
                  </TableCell>
                </tr>
              )}
            </tbody>
          </Table>
        )}

        {pages > 1 && (
          <Pagination
            className="self-center"
            count={pages}
            page={current}
            onChange={setPage}
            label={t('list.pagination.label')}
            getItemLabel={(type, number, selected) =>
              type === 'page' ? t(selected ? 'list.pagination.page' : 'list.pagination.goToPage', { number }) : t(`list.pagination.${type}`)
            }
          />
        )}
      </div>
    </main>
  )
}
