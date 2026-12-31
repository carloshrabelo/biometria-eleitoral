import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useQualityRecords } from '../api/hooks'
import type { QualityRecord } from '../data/qualityRecords'
import {
  goodFingers,
  GOOD_FINGERS_NEEDED,
  QUALITY_THRESHOLD,
  QUALITY_VERDICT_ORDER,
  type QualityVerdict,
  qualityVerdictLabel,
} from '../domain/biometrics'
import i18n from '../i18n'
import { placeName } from '../i18n/places'
import { formatNumber } from '../lib/format'
import { REGIONS, STATES } from '../map/drillDown'
import { registrationPhoto } from '../mocks/avatar'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { Pagination } from '../puniui/components/ui/pagination'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Statistic } from '../puniui/components/ui/statistic'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { cn } from '../puniui/lib/utils'
import { usePageFilters } from '../store/usePageFilters'
import { type AreaLevel, areaName, histogram, nfiqCounts, qualityByArea, summarize } from './aggregate'
import { FingerprintImage } from './FingerprintImage'
import { qualityFilter } from './qualityFilter'

const AREA_PAGE_SIZE = 10
const GALLERY_PAGE_SIZE = 12

type Filters = { region: string; state: string; level: AreaLevel; verdict: QualityVerdict | '' }
const NO_FILTERS: Filters = { region: '', state: '', level: 'region', verdict: '' }

const LEVELS: AreaLevel[] = ['region', 'state', 'zone']
// The verdict's colour: green within the parameters, red to re-enroll. Written out for Tailwind.
const VERDICT_TONE: Record<QualityVerdict, string> = {
  ok: 'bg-success/15 text-success-ink',
  face: 'bg-destructive/10 text-destructive-ink',
  fingerprints: 'bg-destructive/10 text-destructive-ink',
  both: 'bg-destructive/15 text-destructive-ink',
}

const decimal = (value: number | string) => formatNumber(Number(value), { maximumFractionDigits: 1 })
const percent = (value: number | string) => `${decimal(value)}%`
const pageLabels = (type: 'page' | 'first' | 'previous' | 'next' | 'last', number: number | undefined, selected: boolean) =>
  type === 'page'
    ? i18n.t(selected ? 'reports:quality.pages.page' : 'reports:quality.pages.goTo', { number })
    : i18n.t(`reports:quality.pages.${type}`)
/** How bad a collection is, to show the worst first: the face and the good fingerprints, each against its threshold. */
const badness = (record: QualityRecord) =>
  Math.max(0, QUALITY_THRESHOLD.face - record.quality.face) + 10 * Math.max(0, GOOD_FINGERS_NEEDED - goodFingers(record.quality))

/**
 * The quality of the biometric collection, apart from the cases: how good the face and the fingerprints captured at
 * each registration are, how the scores spread (histogram), where the collection is worst (by region, state or zone)
 * and the collections themselves, with the mocked pictures as good as their scores. Filters of its own.
 */
export function QualityPage() {
  const { t } = useTranslation('reports')
  const { data, loading } = useQualityRecords()
  const [filters, setFilters] = usePageFilters('quality', NO_FILTERS)
  const [areaPage, setAreaPage] = useState(1)
  const [galleryPage, setGalleryPage] = useState(1)
  const change = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setAreaPage(1)
    setGalleryPage(1)
  }

  const records = useMemo(
    () =>
      (data ?? []).filter(
        (record) => (!filters.region || record.regionId === filters.region) && (!filters.state || record.stateId === filters.state),
      ),
    [data, filters.region, filters.state],
  )
  const total = useMemo(() => summarize('total', records), [records])
  const bins = useMemo(() => histogram(records), [records])
  const nfiq = useMemo(() => nfiqCounts(records), [records])
  const areas = useMemo(() => qualityByArea(records, filters.level), [records, filters.level])
  const collections = useMemo(
    () => records.filter((record) => !filters.verdict || record.verdict === filters.verdict).sort((a, b) => badness(b) - badness(a)),
    [records, filters.verdict],
  )

  const areaPages = Math.max(1, Math.ceil(areas.length / AREA_PAGE_SIZE))
  const areaCurrent = Math.min(areaPage, areaPages)
  const areaRows = areas.slice((areaCurrent - 1) * AREA_PAGE_SIZE, areaCurrent * AREA_PAGE_SIZE)
  const galleryPages = Math.max(1, Math.ceil(collections.length / GALLERY_PAGE_SIZE))
  const galleryCurrent = Math.min(galleryPage, galleryPages)
  const cards = collections.slice((galleryCurrent - 1) * GALLERY_PAGE_SIZE, galleryCurrent * GALLERY_PAGE_SIZE)
  const states = STATES.filter((state) => !filters.region || state.region === filters.region).sort((a, b) => a.abbr.localeCompare(b.abbr))

  return (
    <main data-component="QualityPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 p-4 sm:p-6">
        <header className="flex flex-col gap-1">
          <h1 className="m-0 text-2xl font-bold">{t('quality.title')}</h1>
          <p className="m-0 text-sm text-muted-foreground">
            {t('quality.description', { face: QUALITY_THRESHOLD.face, finger: QUALITY_THRESHOLD.finger, fingers: GOOD_FINGERS_NEEDED })}
          </p>
        </header>

        <div data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label={t('quality.filters.region')}
            value={filters.region}
            onChange={(region) => change({ region, state: '' })}
            options={[
              { value: '', label: t('quality.filters.all') },
              ...REGIONS.map((region) => ({ value: region.id, label: placeName({ kind: 'region', id: region.id, name: region.name }) })),
            ]}
          />
          <Select
            label={t('quality.filters.state')}
            value={filters.state}
            onChange={(state) => change({ state })}
            options={[{ value: '', label: t('quality.filters.all') }, ...states.map((state) => ({ value: state.id, label: state.abbr }))]}
          />
        </div>

        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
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
                <Statistic
                  title={t('quality.totals.goodFingers')}
                  value={total.goodFingersAverage}
                  formatter={decimal}
                  suffix={t('ofTen')}
                />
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

            <section aria-labelledby="collections" data-part="gallery" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="collections" className="m-0 text-lg font-bold">
                    {t('quality.gallery.title')}
                  </h2>
                  <p className="m-0 text-sm text-muted-foreground">{t('quality.gallery.description')}</p>
                </div>
                <div className="w-56">
                  <Select
                    label={t('quality.gallery.filter')}
                    value={filters.verdict}
                    onChange={(verdict) => change({ verdict })}
                    options={[
                      { value: '' as const, label: t('quality.gallery.all') },
                      ...QUALITY_VERDICT_ORDER.map((verdict) => ({ value: verdict, label: qualityVerdictLabel(verdict) })),
                    ]}
                  />
                </div>
              </div>
              <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
                {t('quality.gallery.count', { count: collections.length, formatted: formatNumber(collections.length) })}
              </p>
              <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
                {cards.map((record) => (
                  <li key={record.id}>
                    <CollectionCard record={record} />
                  </li>
                ))}
              </ul>
              {galleryPages > 1 && (
                <Pagination
                  className="self-center"
                  count={galleryPages}
                  page={galleryCurrent}
                  onChange={setGalleryPage}
                  label={t('quality.gallery.pagination')}
                  getItemLabel={pageLabels}
                />
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}

/** One collection: the illustrated face and the ten drawn fingerprints, each as good as its score, with the scores. */
function CollectionCard({ record }: { record: QualityRecord }) {
  const { t } = useTranslation(['reports', 'common'])
  const { quality } = record
  const photo = useMemo(
    () => registrationPhoto(record.caseId, record.id, record.position, record.sex, record.firstSex, record.sameName),
    [record],
  )
  const faceGood = quality.face >= QUALITY_THRESHOLD.face
  return (
    <article
      data-component="CollectionCard"
      data-id={record.id}
      data-verdict={record.verdict}
      aria-labelledby={`collection-${record.id}`}
      className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-3"
    >
      <div className="flex items-start gap-3">
        <figure className="m-0 flex flex-none flex-col items-center gap-1">
          <img src={photo} alt="" className="h-24 w-18 rounded-xl object-cover" style={{ filter: qualityFilter(quality.face) }} />
          <figcaption className={cn('text-xs font-bold tabular-nums', faceGood ? 'text-success-ink' : 'text-destructive-ink')}>
            {t('quality.card.face', { score: quality.face })}
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={`collection-${record.id}`} className="m-0 truncate text-base font-bold">
            {record.name}
          </h3>
          <p className="m-0 text-xs text-muted-foreground">
            {t('common:zoneOfMunicipality', { number: record.zoneNumber, municipality: record.municipality })}/{record.stateAbbr}
          </p>
          <span className={cn('self-start rounded-full px-2 py-0.5 text-xs font-bold', VERDICT_TONE[record.verdict])}>
            {qualityVerdictLabel(record.verdict)}
          </span>
          <p className="m-0 text-xs text-muted-foreground">
            {t('quality.card.goodFingers', { good: goodFingers(quality) })} ·{' '}
            <Link to={`/casos/${record.caseId}`} className="font-bold text-primary-ink">
              {t('quality.card.viewCase')} <span className="sr-only">{t('quality.card.viewCaseOf', { name: record.name })}</span>
            </Link>
          </p>
        </div>
      </div>
      <ul
        aria-label={t('quality.card.fingerprintsOf', { name: record.name })}
        className="m-0 grid list-none grid-cols-5 gap-x-1 gap-y-2 p-0"
      >
        {quality.fingers.map(({ hand, finger, score, nfiq }) => {
          const good = score >= QUALITY_THRESHOLD.finger
          return (
            <li key={`${hand}-${finger}`} data-score={score} className="flex flex-col items-center gap-0.5 text-center">
              <FingerprintImage seed={`${record.id}-${hand}-${finger}`} score={score} className="h-12 w-9" />
              <span className="sr-only">
                {t('quality.card.finger', { finger: t(`quality.fingers.${finger}`), hand: t(`quality.hands.${hand}`) })}
              </span>
              <span className={cn('text-xs font-bold tabular-nums', good ? 'text-success-ink' : 'text-destructive-ink')}>{score}</span>
              <span className="text-[0.625rem] text-muted-foreground">NFIQ {nfiq}</span>
              <span className="sr-only">{good ? t('quality.card.within') : t('quality.card.below')}</span>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
