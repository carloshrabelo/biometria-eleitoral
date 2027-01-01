import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { QUALITY_THRESHOLD, QUALITY_VERDICT_ORDER, qualityVerdictLabel } from '../domain/biometrics'
import { formatNumber } from '../lib/format'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Statistic } from '../puniui/components/ui/statistic'
import { histogram, nfiqCounts, summarize } from './aggregate'
import { useQuality } from './context'
import { decimal, percent } from './format'

/** The Qualidade overview: the totals, how the face and fingerprint scores spread, the verdicts and the NFIQ classes. */
export function OverviewPage() {
  const { t } = useTranslation('reports')
  const { records } = useQuality()
  const total = useMemo(() => summarize('total', records), [records])
  const bins = useMemo(() => histogram(records), [records])
  const nfiq = useMemo(() => nfiqCounts(records), [records])

  return (
    <div data-component="OverviewPage" className="flex flex-col gap-8">
      <section aria-labelledby="totals" data-part="totals" className="flex flex-col gap-3">
        <h2 id="totals" className="sr-only">
          {t('quality.totals.title')}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Statistic
            title={t('quality.totals.registrations')}
            value={total.registrations}
            formatter={(value) => formatNumber(Number(value))}
          />
          <Statistic title={t('quality.totals.within')} value={total.withinPercent} formatter={percent} />
          <Statistic title={t('quality.totals.faceAverage')} value={total.faceAverage} formatter={decimal} />
          <Statistic title={t('quality.totals.goodFingers')} value={total.goodFingersAverage} formatter={decimal} suffix={t('ofTen')} />
          <Statistic title={t('quality.totals.nfiqAverage')} value={total.nfiqAverage} formatter={decimal} />
        </div>
      </section>

      <section aria-labelledby="histogram-title" data-part="histogram" className="flex flex-col gap-3">
        <div>
          <h2 id="histogram-title" className="m-0 text-lg font-bold">
            {t('quality.histogram.title')}
          </h2>
          <p className="m-0 text-sm text-muted-foreground">
            {t('quality.histogram.description', { finger: QUALITY_THRESHOLD.finger, face: QUALITY_THRESHOLD.face })}
          </p>
        </div>
        <BarChart
          label={t('quality.histogram.chart')}
          data={bins}
          xKey="range"
          xText={t('quality.histogram.range')}
          series={[
            { key: 'face', label: t('quality.histogram.faces'), color: 'chart-4' },
            { key: 'fingerprints', label: t('quality.histogram.fingerprints'), color: 'chart-1' },
          ]}
          height={240}
          formatValue={percent}
          showTableText={t('chart.showTable')}
          hideTableText={t('chart.hideTable')}
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <BarChart
            label={t('quality.histogram.verdictChart')}
            data={QUALITY_VERDICT_ORDER.map((verdict) => ({
              status: qualityVerdictLabel(verdict),
              registrations: total.verdicts[verdict],
            }))}
            xKey="status"
            xText={t('quality.histogram.verdictStatus')}
            series={[{ key: 'registrations', label: t('quality.histogram.registrations'), color: 'chart-1' }]}
            orientation="horizontal"
            height={200}
            formatValue={formatNumber}
            showTableText={t('chart.showTable')}
            hideTableText={t('chart.hideTable')}
          />
          <BarChart
            label={t('quality.histogram.nfiqChart')}
            data={nfiq.map((fingerprints, index) => ({ nfiq: `NFIQ ${index + 1}`, fingerprints }))}
            xKey="nfiq"
            xText="NFIQ"
            series={[{ key: 'fingerprints', label: t('quality.histogram.fingerprints'), color: 'chart-2' }]}
            height={200}
            formatValue={formatNumber}
            showTableText={t('chart.showTable')}
            hideTableText={t('chart.hideTable')}
          />
        </div>
      </section>
    </div>
  )
}
