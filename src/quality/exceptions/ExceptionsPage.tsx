import { DownloadSimpleIcon, MapPinIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ZoneQuality } from '../../api/backend'
import { useZoneQuality } from '../../api/hooks'
import { download, toCsv } from '../../domain/csv'
import type { Indicator } from '../../domain/reenrollment'
import { currentLanguage } from '../../i18n'
import { placeName } from '../../i18n/places'
import { formatNumber } from '../../lib/format'
import { REGIONS, STATES } from '../../map/drillDown'
import { Button } from '../../puniui/components/ui/button'
import { Empty } from '../../puniui/components/ui/empty'
import { Pagination } from '../../puniui/components/ui/pagination'
import { Select } from '../../puniui/components/ui/select'
import { Skeleton } from '../../puniui/components/ui/skeleton'
import { Statistic } from '../../puniui/components/ui/statistic'
import { Table, TableCell, TableHeadCell } from '../../puniui/components/ui/table'
import { useApp } from '../../store/useApp'
import { usePageFilters } from '../../store/usePageFilters'
import { useQuality } from '../context'
import { decimal, pageLabels, percent } from '../format'
import { COUNTED_GROUPS, DEFAULT_CRITERION, EXCEPTION_INDICATORS, type ExceptionZone, exceptionZones, LIMITS } from './exceptions'

const PAGE_SIZE = 10
const GROUPS = ['faceOnly', 'fingerprintOnly', 'both'] as const

type Criterion = { indicator: Indicator; limit: number }

/** The map at the zone: its state's level, with the zone in the Análise (what the map shows for a chosen office). */
function openZoneOnMap({ office }: ZoneQuality) {
  const state = STATES.find(({ id }) => id === office.stateId)
  const region = state && REGIONS.find(({ id }) => id === state.region)
  const map = useApp.getState()
  if (state && region) map.navigate({ kind: 'state', region, state })
  map.analyzeOffice(office)
}

/** How far the zone's share goes past the limit: a bar up to the share, the part past the limit in red, a mark at the limit. */
function ExcessBar({ share, limit }: { share: number; limit: number }) {
  return (
    <span data-component="ExcessBar" aria-hidden="true" className="relative block h-2 w-24 overflow-hidden rounded-full bg-muted">
      <span className="absolute inset-y-0 left-0 bg-muted-foreground/40" style={{ width: `${limit}%` }} />
      <span className="absolute inset-y-0 bg-destructive" style={{ left: `${limit}%`, width: `${Math.min(share, 100) - limit}%` }} />
      <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${limit}%` }} />
    </span>
  )
}

/**
 * Gestão por exceção: the electoral zones whose share of voters to re-enroll goes past a limit, in the layout's region
 * and state, the worst first, with what it adds up to, each zone leading to the map, and the whole list as CSV.
 */
export function ExceptionsPage() {
  const { t } = useTranslation('exceptions')
  const { region, state } = useQuality().filters
  const { data, loading, error } = useZoneQuality()
  const [saved, setSaved] = usePageFilters<Criterion>('quality-exceptions', DEFAULT_CRITERION)
  // Only values this version offers (an older one may have kept others).
  const indicator = EXCEPTION_INDICATORS.includes(saved.indicator) ? saved.indicator : DEFAULT_CRITERION.indicator
  const limit = LIMITS.includes(saved.limit) ? saved.limit : DEFAULT_CRITERION.limit
  const criterion: Criterion = { indicator, limit }
  const [page, setPage] = useState(1)
  const change = (patch: Partial<Criterion>) => {
    setSaved({ ...criterion, ...patch })
    setPage(1)
  }

  const result = useMemo(() => exceptionZones(data ?? [], { indicator, limit, region, state }), [data, indicator, limit, region, state])
  const pages = Math.max(1, Math.ceil(result.zones.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = result.zones.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const counted = COUNTED_GROUPS[criterion.indicator]
  const indicatorLabel = t(`indicators.${criterion.indicator}`)
  const limitLabel = percent(criterion.limit)

  const exportCsv = () =>
    download(
      t('list.fileName'),
      toCsv(
        (['zone', 'state', 'voters', 'reenroll', ...GROUPS, 'share', 'excess'] as const).map((column) => t(`csv.${column}`)),
        result.zones.map(({ zone, voters, reenroll, share, excess }) => [
          placeName(zone.office),
          zone.stateAbbr,
          voters,
          reenroll,
          ...GROUPS.map((group) => (counted[group] ? zone.reenrollment[group] : '')),
          decimal(share),
          decimal(excess),
        ]),
        currentLanguage() === 'pt' ? ';' : ',',
      ),
    )

  const cell = (row: ExceptionZone, group: (typeof GROUPS)[number]) =>
    counted[group] ? (
      formatNumber(row.zone.reenrollment[group])
    ) : (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t('list.notCounted')}</span>
      </>
    )

  return (
    <section data-component="ExceptionsPage" aria-labelledby="ExceptionsPage-title" className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 id="ExceptionsPage-title" className="m-0 text-lg font-bold">
          {t('title')}
        </h2>
        <p className="m-0 text-sm text-muted-foreground">{t('description')}</p>
      </header>

      <fieldset data-part="criterion" className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2 lg:grid-cols-4">
        <legend className="sr-only">{t('controls.label')}</legend>
        <Select
          label={t('controls.indicator')}
          value={criterion.indicator}
          onChange={(indicator) => change({ indicator })}
          options={EXCEPTION_INDICATORS.map((indicator) => ({ value: indicator, label: t(`indicators.${indicator}`) }))}
        />
        <Select
          label={t('controls.limit')}
          value={String(criterion.limit)}
          onChange={(limit) => change({ limit: Number(limit) })}
          options={LIMITS.map((limit) => ({ value: String(limit), label: t('controls.limitOption', { value: percent(limit) }) }))}
        />
      </fieldset>

      {error && !data ? (
        <p role="alert" className="m-0 text-destructive-ink">
          {t('error')}
        </p>
      ) : loading && !data ? (
        <div data-part="loading" className="flex flex-col gap-3">
          <span className="sr-only">{t('loading')}</span>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} aria-hidden="true" className="h-16 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <section
            aria-label={t('summary.label')}
            data-part="summary"
            className="grid gap-4 rounded-2xl border-2 border-border bg-card p-4 sm:grid-cols-3"
          >
            <Statistic
              title={t('summary.zones')}
              value={result.zones.length}
              formatter={(value) => formatNumber(Number(value))}
              suffix={
                <span className="text-base font-semibold text-muted-foreground">
                  {t('summary.zonesOf', { total: formatNumber(result.considered) })}
                </span>
              }
            />
            <Statistic title={t('summary.reenroll')} value={result.reenroll} formatter={(value) => formatNumber(Number(value))} />
            <Statistic title={t('summary.shareOfAll')} value={result.shareOfAll} formatter={percent} />
          </section>

          <section aria-labelledby="exceptions-list" data-part="list" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 id="exceptions-list" className="m-0 text-base font-bold">
                  {t('list.title')}
                </h3>
                <p className="m-0 text-sm text-muted-foreground">{t('list.description')}</p>
              </div>
              <Button
                variant="secondary"
                startIcon={<DownloadSimpleIcon weight="bold" />}
                disabled={!result.zones.length}
                onClick={exportCsv}
              >
                {t('list.exportCsv')}
              </Button>
            </div>
            <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
              {t('list.count', { count: result.zones.length, formatted: formatNumber(result.zones.length) })}
            </p>

            {result.zones.length === 0 ? (
              <Empty
                className="rounded-2xl border-2 border-dashed border-border"
                description={t('empty', { limit: limitLabel, indicator: indicatorLabel, highest: percent(result.highestShare) })}
              />
            ) : (
              <>
                <Table
                  caption={t('list.caption', { indicator: indicatorLabel, limit: limitLabel })}
                  size="small"
                  containerClassName="max-w-full"
                >
                  <thead>
                    <tr>
                      <TableHeadCell scope="col" align="right">
                        <abbr title={t('columns.rank')} className="no-underline">
                          #
                        </abbr>
                      </TableHeadCell>
                      <TableHeadCell scope="col">{t('columns.zone')}</TableHeadCell>
                      <TableHeadCell scope="col">{t('columns.state')}</TableHeadCell>
                      <TableHeadCell scope="col" align="right">
                        {t('columns.voters')}
                      </TableHeadCell>
                      <TableHeadCell scope="col" align="right">
                        {t('columns.reenroll')}
                      </TableHeadCell>
                      {GROUPS.map((group) => (
                        <TableHeadCell key={group} scope="col" align="right">
                          {t(`columns.${group}`)}
                        </TableHeadCell>
                      ))}
                      <TableHeadCell scope="col" align="right">
                        {t('columns.share')}
                      </TableHeadCell>
                      <TableHeadCell scope="col">{t('columns.excess')}</TableHeadCell>
                      <TableHeadCell scope="col">
                        <span className="sr-only">{t('columns.onMap')}</span>
                      </TableHeadCell>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={row.zone.office.id} data-id={row.zone.office.id}>
                        <TableCell align="right" className="tabular-nums">
                          {formatNumber((current - 1) * PAGE_SIZE + index + 1)}
                        </TableCell>
                        <TableCell className="text-sm">{placeName(row.zone.office)}</TableCell>
                        <TableCell>{row.zone.stateAbbr}</TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {formatNumber(row.voters)}
                        </TableCell>
                        <TableCell align="right" className="font-bold tabular-nums">
                          {formatNumber(row.reenroll)}
                        </TableCell>
                        {GROUPS.map((group) => (
                          <TableCell key={group} align="right" className="tabular-nums text-muted-foreground">
                            {cell(row, group)}
                          </TableCell>
                        ))}
                        <TableCell align="right" className="font-bold tabular-nums">
                          {percent(row.share)}
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-2">
                            <ExcessBar share={row.share} limit={criterion.limit} />
                            <span className="text-sm font-bold whitespace-nowrap text-destructive-ink tabular-nums">
                              <span aria-hidden="true">{t('list.excess', { value: decimal(row.excess) })}</span>
                              <span className="sr-only">{t('list.excessLabel', { value: decimal(row.excess) })}</span>
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>
                          <Link
                            to="/mapa"
                            onClick={() => openZoneOnMap(row.zone)}
                            className="inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap text-primary-ink underline"
                          >
                            <MapPinIcon weight="bold" aria-hidden="true" />
                            {t('list.viewOnMap')}
                            <span className="sr-only">: {placeName(row.zone.office)}</span>
                          </Link>
                        </TableCell>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                {pages > 1 && (
                  <Pagination
                    className="self-center"
                    count={pages}
                    page={current}
                    onChange={setPage}
                    label={t('list.pagination')}
                    getItemLabel={pageLabels}
                  />
                )}
              </>
            )}
          </section>
        </>
      )}
    </section>
  )
}
