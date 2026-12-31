import { useTranslation } from 'react-i18next'
import type { LevelReport, ReportRow } from '../data/schema'
import type { Totals } from '../domain/types'
import { formatNumber } from '../lib/format'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Statistic } from '../puniui/components/ui/statistic'

/** In a state, the zones with the most occurrences (there are tens or hundreds). */
const MAX_ZONES = 10

/**
 * Dashboard: the current level's numbers and the duplicates and pluralities of the areas below (from the level's
 * report).
 */
export function DashboardPanel({
  totals,
  report,
  areaName,
}: {
  totals: Totals
  report?: LevelReport
  /** A row's name in the current language (a region, a state or an electoral zone). */
  areaName: (row: ReportRow) => string
}) {
  const { t } = useTranslation('map')
  const formatValue = (value: number | string) => formatNumber(Number(value))
  const rows = [...(report?.rows ?? [])]
    .sort((a, b) => b.duplicates.occurrences - a.duplicates.occurrences)
    .slice(0, report?.level === 'state' ? MAX_ZONES : undefined)
    .map((row) => ({ area: areaName(row), duplicates: row.duplicates.duplicates, pluralities: row.duplicates.pluralities }))
  const level = report?.level ?? 'country'

  return (
    <div data-component="DashboardPanel" className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <Statistic title={t('measures.totalVoters')} value={totals.totalVoters} formatter={formatValue} valueClassName="text-lg" />
        <Statistic title={t('measures.belowThresholds')} value={totals.belowThresholds} formatter={formatValue} valueClassName="text-lg" />
        <Statistic
          title={t('measures.duplicates')}
          value={report?.total.duplicates.duplicates ?? 0}
          formatter={formatValue}
          valueClassName="text-lg"
        />
        <Statistic
          title={t('measures.pluralities')}
          value={report?.total.duplicates.pluralities ?? 0}
          formatter={formatValue}
          valueClassName="text-lg"
        />
      </div>
      <BarChart
        label={level === 'state' ? t('dashboard.topZones', { max: MAX_ZONES }) : t(`dashboard.byArea.${level}`)}
        data={rows}
        xKey="area"
        xText={t(`dashboard.axis.${level}`)}
        series={[
          { key: 'duplicates', label: t('measures.duplicates'), color: 'destructive' },
          { key: 'pluralities', label: t('measures.pluralities'), color: 'chart-2' },
        ]}
        orientation="horizontal"
        height={240}
        formatValue={formatNumber}
        showTableText={t('chart.showTable')}
        hideTableText={t('chart.hideTable')}
      />
    </div>
  )
}
