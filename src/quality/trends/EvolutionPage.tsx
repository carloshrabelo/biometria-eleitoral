import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { placeName } from '../../i18n/places'
import { formatNumber } from '../../lib/format'
import { LineChart } from '../../puniui/components/ui/chart/line-chart'
import { Empty } from '../../puniui/components/ui/empty'
import { Table, TableCell, TableHeadCell } from '../../puniui/components/ui/table'
import { useQuality } from '../context'
import { decimal, percent } from '../format'
import { qualityByYear, readTrend, reenrollByRegionYear } from './aggregate'
import { useChartTexts } from './chartTexts'

/** Biografia da qualidade: the collection quality over the collection years, overall and by region. */
export function EvolutionPage() {
  const { t } = useTranslation('trends')
  const { records, loading, filters } = useQuality()
  const chartTexts = useChartTexts()
  const years = useMemo(() => qualityByYear(records), [records])
  const byRegion = useMemo(() => reenrollByRegionYear(records), [records])
  const reading = readTrend(years)
  const data = years.map((year) => ({
    year: String(year.year),
    within: year.withinPercent,
    reenroll: year.reenrollPercent,
    face: year.faceAverage,
    goodFingers: year.goodFingersAverage,
  }))
  const common = { data, xKey: 'year', xText: t('evolution.year'), loading, ...chartTexts }

  const change = reading
    ? reading.withinChange > 0
      ? t('evolution.changeUp', { points: decimal(reading.withinChange) })
      : reading.withinChange < 0
        ? t('evolution.changeDown', { points: decimal(-reading.withinChange) })
        : t('evolution.changeSame')
    : ''

  return (
    <div data-component="EvolutionPage" className="flex flex-col gap-8">
      <section aria-labelledby="EvolutionPage-title" data-part="evolution" className="flex flex-col gap-3">
        <div>
          <h2 id="EvolutionPage-title" className="m-0 text-lg font-bold">
            {t('title')}
          </h2>
          <p className="m-0 text-sm text-muted-foreground">{t('evolution.description')}</p>
        </div>

        {!loading && !records.length ? (
          <Empty description={t('evolution.empty')} />
        ) : (
          <>
            {!loading && (
              <p data-part="reading" className="m-0 rounded-2xl border-2 border-border bg-card p-4 text-sm">
                {reading
                  ? t('evolution.reading', {
                      best: reading.best.year,
                      bestWithin: percent(reading.best.withinPercent),
                      worst: reading.worst.year,
                      worstWithin: percent(reading.worst.withinPercent),
                      first: reading.first.year,
                      last: reading.last.year,
                      change,
                    })
                  : t('evolution.oneYear')}
              </p>
            )}
            <LineChart
              {...common}
              label={t('evolution.shareChart')}
              series={[
                { key: 'within', label: t('evolution.within'), color: 'chart-2' },
                { key: 'reenroll', label: t('evolution.reenroll'), color: 'chart-5' },
              ]}
              pattern
              formatValue={percent}
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <LineChart
                {...common}
                label={t('evolution.faceChart')}
                series={[{ key: 'face', label: t('evolution.face'), color: 'chart-4' }]}
                height={200}
                formatValue={decimal}
              />
              <LineChart
                {...common}
                label={t('evolution.fingersChart')}
                series={[{ key: 'goodFingers', label: t('evolution.goodFingers'), color: 'chart-1' }]}
                height={200}
                formatValue={decimal}
              />
            </div>
          </>
        )}
      </section>

      {!filters.region && (loading || byRegion.regions.length > 1) && (
        <section aria-labelledby="EvolutionPage-regions" data-part="regions" className="flex flex-col gap-3">
          <div>
            <h2 id="EvolutionPage-regions" className="m-0 text-lg font-bold">
              {t('evolution.regionTitle')}
            </h2>
            <p className="m-0 text-sm text-muted-foreground">{t('evolution.regionDescription')}</p>
          </div>
          <LineChart
            {...chartTexts}
            loading={loading}
            label={t('evolution.regionChart')}
            data={byRegion.rows}
            xKey="year"
            xText={t('evolution.year')}
            series={byRegion.regions.map(({ regionId, regionName }) => ({
              key: regionId,
              label: placeName({ kind: 'region', id: regionId, name: regionName }),
            }))}
            pattern
            height={280}
            formatValue={percent}
          />
        </section>
      )}

      {!loading && years.length > 0 && (
        <section aria-labelledby="EvolutionPage-table" data-part="years" className="flex flex-col gap-3">
          <h2 id="EvolutionPage-table" className="m-0 text-lg font-bold">
            {t('evolution.tableTitle')}
          </h2>
          <Table caption={t('evolution.caption')} size="small" containerClassName="max-w-full">
            <thead>
              <tr>
                <TableHeadCell scope="col">{t('evolution.year')}</TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.registrations')}
                </TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.within')}
                </TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.reenroll')}
                </TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.face')}
                </TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.goodFingers')}
                </TableHeadCell>
                <TableHeadCell scope="col" align="right">
                  {t('evolution.nfiq')}
                </TableHeadCell>
              </tr>
            </thead>
            <tbody>
              {years.map((year) => (
                <tr key={year.year} data-id={year.year}>
                  <TableCell className="font-bold tabular-nums">{year.year}</TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {formatNumber(year.registrations)}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {percent(year.withinPercent)}
                  </TableCell>
                  <TableCell align="right" className="font-bold tabular-nums">
                    {percent(year.reenrollPercent)}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {decimal(year.faceAverage)}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {decimal(year.goodFingersAverage)}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {decimal(year.nfiqAverage)}
                  </TableCell>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
      )}
    </div>
  )
}
