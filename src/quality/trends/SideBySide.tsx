import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../lib/format'
import { BarChart } from '../../puniui/components/ui/chart/bar-chart'
import type { ChartColor } from '../../puniui/components/ui/chart/chart-frame'
import { Checkbox } from '../../puniui/components/ui/checkbox'
import { Select } from '../../puniui/components/ui/select'
import { Table, TableCell, TableHeadCell } from '../../puniui/components/ui/table'
import { usePageFilters } from '../../store/usePageFilters'
import { type AreaQuality, areaName, qualityByArea, summarize } from '../aggregate'
import { useQuality } from '../context'
import { decimal, percent } from '../format'
import { COMPARED_METRICS, type ComparedMetric, MAX_COMPARED, MIN_COMPARED, pickedAreas, versusAverage } from './aggregate'
import { useChartTexts } from './chartTexts'

type SideLevel = 'region' | 'state'
const LEVELS: SideLevel[] = ['region', 'state']
const AREA_COLORS: ChartColor[] = ['chart-1', 'chart-2', 'chart-3', 'chart-4']
/** The comparison's filters: the level and the picked areas (null: none picked yet, the worst and the best shown). */
type SideFilters = { level: SideLevel; picked: string[] | null }

const format = (metric: ComparedMetric, value: number) => (metric === 'withinPercent' ? percent(value) : decimal(value))
const seriesKey = (key: string) => `area-${key}`

/** Side by side: 2 to 4 regions or states, their metrics next to each other and against the average of all. */
export function SideBySide() {
  const { t } = useTranslation(['trends', 'reports'])
  const { records, loading } = useQuality()
  const chartTexts = useChartTexts()
  const [filters, setFilters] = usePageFilters<SideFilters>('quality-side-by-side', { level: 'region', picked: null })
  const areas = useMemo(() => qualityByArea(records, filters.level), [records, filters.level])
  const average = useMemo(() => summarize('all', records), [records])
  const chosen = pickedAreas(areas, filters.picked ?? undefined)
  const chosenKeys = new Set(chosen.map(({ key }) => key))
  const choices = [...areas].sort((a, b) => areaName(a).localeCompare(areaName(b)))

  const toggle = (key: string, checked: boolean) =>
    setFilters((current) => ({
      ...current,
      picked: checked ? [...chosenKeys, key] : [...chosenKeys].filter((other) => other !== key),
    }))

  const series = [
    ...chosen.map((area, index) => ({ key: seriesKey(area.key), label: areaName(area), color: AREA_COLORS[index] })),
    { key: 'average', label: t('comparison.average'), color: 'muted' as const },
  ]
  const chartData = (metrics: ComparedMetric[]) =>
    metrics.map((metric) => ({
      metric: t(`comparison.metrics.${metric}`),
      ...Object.fromEntries(chosen.map((area) => [seriesKey(area.key), area[metric]])),
      average: average[metric],
    }))
  const chartProps = { xKey: 'metric', xText: t('comparison.metric'), series, loading, height: 240, ...chartTexts }

  return (
    <section data-component="SideBySide" aria-labelledby="side-by-side" data-part="side-by-side" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="side-by-side" className="m-0 text-lg font-bold">
            {t('comparison.title')}
          </h2>
          <p className="m-0 text-sm text-muted-foreground">{t('comparison.description', { min: MIN_COMPARED, max: MAX_COMPARED })}</p>
        </div>
        <div className="w-48">
          <Select
            label={t('comparison.level')}
            value={filters.level}
            onChange={(level) => setFilters({ level, picked: null })}
            options={LEVELS.map((level) => ({ value: level, label: t(`reports:quality.levels.${level}`) }))}
          />
        </div>
      </div>

      {!loading && areas.length < MIN_COMPARED ? (
        <p className="m-0 text-sm text-muted-foreground">{t('comparison.notEnough', { min: MIN_COMPARED })}</p>
      ) : (
        <>
          <fieldset className="m-0 rounded-2xl border-2 border-border bg-card p-3">
            <legend className="px-1 text-sm font-bold">
              {t('comparison.pick')}{' '}
              <span className="font-normal text-muted-foreground">
                ({t('comparison.picked', { count: chosen.length, max: MAX_COMPARED })})
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-4 lg:grid-cols-7">
              {choices.map((area) => {
                const checked = chosenKeys.has(area.key)
                return (
                  <Checkbox
                    key={area.key}
                    label={areaName(area)}
                    checked={checked}
                    disabled={!checked && chosen.length >= MAX_COMPARED}
                    onChange={(value) => toggle(area.key, value)}
                    size="small"
                  />
                )
              })}
            </div>
          </fieldset>

          {chosen.length < MIN_COMPARED ? (
            <output className="m-0 block text-sm font-bold text-destructive-ink">{t('comparison.tooFew', { min: MIN_COMPARED })}</output>
          ) : (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <BarChart
                  {...chartProps}
                  label={t('comparison.scoresChart')}
                  data={chartData(['withinPercent', 'faceAverage'])}
                  formatValue={decimal}
                />
                <BarChart
                  {...chartProps}
                  label={t('comparison.fingersChart')}
                  data={chartData(['goodFingersAverage', 'nfiqAverage'])}
                  formatValue={decimal}
                />
              </div>
              <Table caption={t('comparison.caption')} size="small" containerClassName="max-w-full">
                <thead>
                  <tr>
                    <TableHeadCell scope="col">{t(`reports:quality.levels.${filters.level}`)}</TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      {t('reports:quality.areas.registrations')}
                    </TableHeadCell>
                    {COMPARED_METRICS.map(({ key }) => (
                      <TableHeadCell key={key} scope="col" align="right">
                        {t(`comparison.metrics.${key}`)}
                      </TableHeadCell>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chosen.map((area) => (
                    <tr key={area.key} data-id={area.key}>
                      <TableCell className="font-bold">{areaName(area)}</TableCell>
                      <TableCell align="right" className="tabular-nums">
                        {formatNumber(area.registrations)}
                      </TableCell>
                      {COMPARED_METRICS.map(({ key }) => (
                        <MetricCell key={key} area={area} average={average} metric={key} />
                      ))}
                    </tr>
                  ))}
                  <tr data-id="average" className="bg-muted/40">
                    <TableCell className="font-bold">{t('comparison.average')}</TableCell>
                    <TableCell align="right" className="tabular-nums">
                      {formatNumber(average.registrations)}
                    </TableCell>
                    {COMPARED_METRICS.map(({ key }) => (
                      <TableCell key={key} align="right" className="tabular-nums">
                        {format(key, average[key])}
                      </TableCell>
                    ))}
                  </tr>
                </tbody>
              </Table>
            </>
          )}
        </>
      )}
    </section>
  )
}

/** An area's metric and, under it, its difference from the average: a sign, an arrow and the verdict for screen readers. */
function MetricCell({ area, average, metric }: { area: AreaQuality; average: AreaQuality; metric: ComparedMetric }) {
  const { t } = useTranslation('trends')
  const { difference, verdict } = versusAverage(area, average, metric)
  const tone = verdict === 'better' ? 'text-success-ink' : verdict === 'worse' ? 'text-destructive-ink' : 'text-muted-foreground'
  return (
    <TableCell data-component="MetricCell" align="right" className="tabular-nums">
      <span className="block">{format(metric, area[metric])}</span>
      <span className={`block text-xs font-bold ${tone}`}>
        <span aria-hidden="true">{verdict === 'better' ? '▲ ' : verdict === 'worse' ? '▼ ' : '= '}</span>
        {formatNumber(difference, { maximumFractionDigits: 1, signDisplay: 'exceptZero' })}
        <span className="sr-only"> ({t(`comparison.verdict.${verdict}`)})</span>
      </span>
    </TableCell>
  )
}
