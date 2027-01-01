import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../lib/format'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Pagination } from '../puniui/components/ui/pagination'
import { Select } from '../puniui/components/ui/select'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { usePageFilters } from '../store/usePageFilters'
import { type AreaLevel, areaName, qualityByArea } from './aggregate'
import { useQuality } from './context'
import { decimal, pageLabels, percent } from './format'
import { SideBySide } from './trends/SideBySide'

const AREA_PAGE_SIZE = 10
const LEVELS: AreaLevel[] = ['region', 'state', 'zone']

/**
 * The Qualidade comparison: the collection quality by region, state or zone, the worst first; then 2 to 4 regions or
 * states side by side.
 */
export function ComparisonPage() {
  const { t } = useTranslation('reports')
  const { records } = useQuality()
  const [filters, setFilters] = usePageFilters<{ level: AreaLevel }>('quality-comparison', { level: 'region' })
  const [areaPage, setAreaPage] = useState(1)
  const change = (patch: { level: AreaLevel }) => {
    setFilters(patch)
    setAreaPage(1)
  }
  const areas = useMemo(() => qualityByArea(records, filters.level), [records, filters.level])
  const areaPages = Math.max(1, Math.ceil(areas.length / AREA_PAGE_SIZE))
  const areaCurrent = Math.min(areaPage, areaPages)
  const areaRows = areas.slice((areaCurrent - 1) * AREA_PAGE_SIZE, areaCurrent * AREA_PAGE_SIZE)

  return (
    <div data-component="ComparisonPage" className="flex flex-col gap-8">
      <section aria-labelledby="by-area" data-part="areas" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="by-area" className="m-0 text-lg font-bold">
              {t('quality.areas.title', { level: t(`quality.levelsInText.${filters.level}`) })}
            </h2>
            <p className="m-0 text-sm text-muted-foreground">{t('quality.areas.description')}</p>
          </div>
          <div className="w-48">
            <Select
              label={t('quality.areas.viewBy')}
              value={filters.level}
              onChange={(level) => change({ level })}
              options={LEVELS.map((level) => ({ value: level, label: t(`quality.levels.${level}`) }))}
            />
          </div>
        </div>
        {filters.level !== 'zone' && (
          <BarChart
            label={t('quality.areas.chart', { level: t(`quality.levelsInText.${filters.level}`) })}
            data={areas.map((area) => ({
              area: areaName(area),
              within: area.withinPercent,
              reenroll: area.reenrollPercent,
            }))}
            xKey="area"
            xText={t(`quality.levels.${filters.level}`)}
            series={[
              { key: 'reenroll', label: t('quality.areas.reenroll'), color: 'chart-5' },
              { key: 'within', label: t('quality.areas.within'), color: 'chart-2' },
            ]}
            stacked
            orientation="horizontal"
            height={Math.max(160, areas.length * 26 + 60)}
            formatValue={percent}
            showTableText={t('chart.showTable')}
            hideTableText={t('chart.hideTable')}
          />
        )}
        <Table
          caption={t('quality.areas.caption', { level: t(`quality.levelsInText.${filters.level}`) })}
          size="small"
          containerClassName="max-w-full"
        >
          <thead>
            <tr>
              <TableHeadCell scope="col">{t(`quality.levels.${filters.level}`)}</TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t('quality.areas.registrations')}
              </TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t('quality.areas.faceAverage')}
              </TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t('quality.areas.goodFingers')}
              </TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t('quality.areas.nfiqAverage')}
              </TableHeadCell>
              <TableHeadCell scope="col" align="right">
                {t('quality.areas.reenroll')}
              </TableHeadCell>
            </tr>
          </thead>
          <tbody>
            {areaRows.map((area) => (
              <tr key={area.key} data-id={area.key}>
                <TableCell>{areaName(area)}</TableCell>
                <TableCell align="right" className="tabular-nums">
                  {formatNumber(area.registrations)}
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {decimal(area.faceAverage)}
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {decimal(area.goodFingersAverage)}
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {decimal(area.nfiqAverage)}
                </TableCell>
                <TableCell align="right" className="font-bold tabular-nums">
                  {percent(area.reenrollPercent)}
                </TableCell>
              </tr>
            ))}
          </tbody>
        </Table>
        {areaPages > 1 && (
          <Pagination
            className="self-center"
            count={areaPages}
            page={areaCurrent}
            onChange={setAreaPage}
            label={t('quality.areas.pagination')}
            getItemLabel={pageLabels}
          />
        )}
      </section>
      <SideBySide />
    </div>
  )
}
