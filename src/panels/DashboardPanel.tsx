import type { LevelReport } from '../data/schema'
import type { Totals } from '../domain/types'
import { formatNumber } from '../lib/format'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Statistic } from '../puniui/components/ui/statistic'

/** The areas below each level, in the chart's title. */
const AREAS = { country: 'região', region: 'UF', state: 'zona eleitoral' } as const
/** In a state, the zones with the most occurrences (there are tens or hundreds). */
const MAX_ZONES = 10

/**
 * Dashboard: the current level's numbers and the duplicates and pluralities of the areas below (from the level's
 * report).
 */
export function DashboardPanel({ totals, report }: { totals: Totals; report?: LevelReport }) {
  const formatValue = (value: number | string) => formatNumber(Number(value))
  const rows = [...(report?.rows ?? [])]
    .sort((a, b) => b.duplicates.occurrences - a.duplicates.occurrences)
    .slice(0, report?.level === 'state' ? MAX_ZONES : undefined)
    .map(({ name, duplicates }) => ({ area: name, duplicates: duplicates.duplicates, pluralities: duplicates.pluralities }))
  const area = AREAS[report?.level ?? 'country']

  return (
    <div data-component="DashboardPanel" className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <Statistic title="Total de eleitores" value={totals.totalVoters} formatter={formatValue} valueClassName="text-lg" />
        <Statistic title="Abaixo dos parâmetros" value={totals.belowThresholds} formatter={formatValue} valueClassName="text-lg" />
        <Statistic title="Duplicidades" value={report?.total.duplicates.duplicates ?? 0} formatter={formatValue} valueClassName="text-lg" />
        <Statistic
          title="Pluralidades"
          value={report?.total.duplicates.pluralities ?? 0}
          formatter={formatValue}
          valueClassName="text-lg"
        />
      </div>
      <BarChart
        label={
          report?.level === 'state'
            ? `Duplicidades e pluralidades: as ${MAX_ZONES} zonas eleitorais com mais ocorrências`
            : `Duplicidades e pluralidades por ${area}`
        }
        data={rows}
        xKey="area"
        xText={area[0].toUpperCase() + area.slice(1)}
        series={[
          { key: 'duplicates', label: 'Duplicidades', color: 'destructive' },
          { key: 'pluralities', label: 'Pluralidades', color: 'chart-2' },
        ]}
        orientation="horizontal"
        height={240}
        formatValue={formatNumber}
        showTableText="Ver como tabela"
        hideTableText="Ver gráfico"
      />
    </div>
  )
}
