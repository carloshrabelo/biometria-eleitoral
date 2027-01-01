import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useFingerMatches } from '../api/hooks'
import type { FingerMatchRecord } from '../data/fingerMatches'
import { type Finger, MATCH_THRESHOLD } from '../domain/biometrics'
import { failureLabel } from '../domain/cases'
import { download, toCsv } from '../domain/csv'
import { currentLanguage } from '../i18n'
import { placeName } from '../i18n/places'
import { FailureSelect } from '../layout/FailureSelect'
import { formatNumber } from '../lib/format'
import { REGIONS, STATES } from '../map/drillDown'
import { Button } from '../puniui/components/ui/button'
import type { ChartColor } from '../puniui/components/ui/chart/chart-frame'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Statistic } from '../puniui/components/ui/statistic'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { decimal, percent } from '../quality/format'
import { usePageFilters } from '../store/usePageFilters'
import {
  FAILURE_ORDER,
  filterMatches,
  type MatchFilters,
  matchedDistribution,
  matchesByFinger,
  matchTotals,
  NO_FILTERS,
  STRONG_MATCH,
} from './aggregate'

/** Each failure's series colour, near its chip's: a system copy, a re-enrollment, fraud in red. */
const FAILURE_COLORS = { system: 'chart-1', reenrollment: 'chart-3', fraud: 'destructive' } as const satisfies Record<string, ChartColor>
const KINDS: FingerMatchRecord['kind'][] = ['duplicate', 'plurality']

/**
 * Dedos: in the cases, which fingers of the registrations after the first match the first one's and how many (the
 * original system's "Ocorrências por digital" and "Total de digitais"), by failure kind.
 */
export function FingersPage() {
  const { t } = useTranslation(['fingers', 'reports'])
  const { data, loading } = useFingerMatches()
  const [saved, setFilters] = usePageFilters<MatchFilters>('fingers', NO_FILTERS)
  // Filters added later take their initial value.
  const filters = useMemo<MatchFilters>(() => ({ ...NO_FILTERS, ...saved }), [saved])

  const records = useMemo(() => filterMatches(data ?? [], filters), [data, filters])
  const totals = useMemo(() => matchTotals(records), [records])
  const fingers = useMemo(() => matchesByFinger(records), [records])
  const distribution = useMemo(() => matchedDistribution(records), [records])

  const states = STATES.filter((state) => !filters.region || state.region === filters.region).sort((a, b) => a.abbr.localeCompare(b.abbr))
  const fingerName = ({ hand, finger }: Finger) =>
    t('fingerName', { finger: t(`reports:quality.fingers.${finger}`), hand: t(`reports:quality.hands.${hand}`) })
  const series = FAILURE_ORDER.map((failure) => ({ key: failure, label: failureLabel(failure), color: FAILURE_COLORS[failure] }))
  const chartTexts = { showTableText: t('reports:chart.showTable'), hideTableText: t('reports:chart.hideTable') }

  const exportCsv = () =>
    download(
      t('fileName'),
      toCsv(
        [t('byFinger.finger'), ...FAILURE_ORDER.map(failureLabel), t('byFinger.total'), t('byFinger.share')],
        fingers.map((row) => [fingerName(row), row.system, row.reenrollment, row.fraud, row.total, decimal(row.percent)]),
        currentLanguage() === 'pt' ? ';' : ',',
      ),
    )

  return (
    <main data-component="FingersPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex max-w-3xl flex-col gap-1">
            <h1 className="m-0 text-2xl font-bold">{t('title')}</h1>
            <p className="m-0 text-sm text-muted-foreground">{t('description', { threshold: MATCH_THRESHOLD })}</p>
            <p className="m-0 text-sm text-muted-foreground">{t('reading')}</p>
          </div>
          <Button variant="secondary" startIcon={<DownloadSimpleIcon weight="bold" />} disabled={!records.length} onClick={exportCsv}>
            {t('exportCsv')}
          </Button>
        </header>

        <section aria-label={t('filters.label')} data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label={t('filters.region')}
            value={filters.region}
            onChange={(region) => setFilters({ ...filters, region, state: '' })}
            options={[
              { value: '', label: t('filters.all') },
              ...REGIONS.map((region) => ({ value: region.id, label: placeName({ kind: 'region', id: region.id, name: region.name }) })),
            ]}
          />
          <Select
            label={t('filters.state')}
            value={filters.state}
            onChange={(state) => setFilters({ ...filters, state })}
            options={[{ value: '', label: t('filters.allStates') }, ...states.map((state) => ({ value: state.id, label: state.abbr }))]}
          />
          <FailureSelect value={filters.failures} onChange={(failures) => setFilters({ ...filters, failures })} />
          <Select
            label={t('filters.kind')}
            value={filters.kind}
            onChange={(kind) => setFilters({ ...filters, kind })}
            options={[
              { value: '' as const, label: t('filters.all') },
              ...KINDS.map((kind) => ({ value: kind, label: t(`filters.kinds.${kind}`) })),
            ]}
          />
        </section>

        <p aria-live="polite" data-part="count" className="m-0 text-sm text-muted-foreground">
          {loading && !data ? t('loading') : t('count', { count: records.length, formatted: formatNumber(records.length) })}
        </p>

        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : !records.length ? (
          <p data-part="empty" className="m-0 rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground">
            {t('empty')}
          </p>
        ) : (
          <>
            <section aria-labelledby="fingers-totals" data-part="totals">
              <h2 id="fingers-totals" className="sr-only">
                {t('totals.title')}
              </h2>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Statistic
                  title={t('totals.registrations')}
                  value={totals.registrations}
                  formatter={(value) => formatNumber(Number(value))}
                />
                <Statistic
                  title={t('totals.matchedAverage')}
                  value={totals.matchedAverage}
                  formatter={decimal}
                  suffix={t('reports:ofTen')}
                />
                <Statistic title={t('totals.strong', { fingers: STRONG_MATCH })} value={totals.strongPercent} formatter={percent} />
                <Statistic title={t('totals.faceAverage')} value={totals.faceAverage} formatter={decimal} />
              </div>
            </section>

            <section aria-labelledby="by-finger" data-part="by-finger" className="flex flex-col gap-3">
              <div>
                <h2 id="by-finger" className="m-0 text-lg font-bold">
                  {t('byFinger.title')}
                </h2>
                <p className="m-0 text-sm text-muted-foreground">{t('byFinger.description')}</p>
              </div>
              <BarChart
                label={t('byFinger.chart')}
                data={fingers.map((row) => ({
                  finger: fingerName(row),
                  system: row.system,
                  reenrollment: row.reenrollment,
                  fraud: row.fraud,
                }))}
                xKey="finger"
                xText={t('byFinger.finger')}
                series={series}
                stacked
                pattern
                orientation="horizontal"
                height={340}
                formatValue={formatNumber}
                {...chartTexts}
              />
              <Table caption={t('byFinger.caption')} size="small" containerClassName="max-w-full">
                <thead>
                  <tr>
                    <TableHeadCell>{t('byFinger.finger')}</TableHeadCell>
                    {FAILURE_ORDER.map((failure) => (
                      <TableHeadCell key={failure} numeric>
                        {failureLabel(failure)}
                      </TableHeadCell>
                    ))}
                    <TableHeadCell numeric>{t('byFinger.total')}</TableHeadCell>
                    <TableHeadCell numeric>{t('byFinger.share')}</TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {fingers.map((row) => (
                    <tr key={`${row.hand}-${row.finger}`} data-finger={`${row.hand}-${row.finger}`}>
                      <TableHeadCell scope="row">{fingerName(row)}</TableHeadCell>
                      {FAILURE_ORDER.map((failure) => (
                        <TableCell key={failure} numeric>
                          {formatNumber(row[failure])}
                        </TableCell>
                      ))}
                      <TableCell numeric className="font-bold">
                        {formatNumber(row.total)}
                      </TableCell>
                      <TableCell numeric>{percent(row.percent)}</TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </section>

            <section aria-labelledby="distribution" data-part="distribution" className="flex flex-col gap-3">
              <div>
                <h2 id="distribution" className="m-0 text-lg font-bold">
                  {t('distribution.title')}
                </h2>
                <p className="m-0 text-sm text-muted-foreground">{t('distribution.description')}</p>
              </div>
              <BarChart
                label={t('distribution.chart')}
                data={distribution.map((row) => ({
                  matched: String(row.matched),
                  system: row.system,
                  reenrollment: row.reenrollment,
                  fraud: row.fraud,
                }))}
                xKey="matched"
                xText={t('distribution.matched')}
                series={series}
                stacked
                pattern
                height={260}
                formatValue={formatNumber}
                {...chartTexts}
              />
            </section>
          </>
        )}
      </div>
    </main>
  )
}
