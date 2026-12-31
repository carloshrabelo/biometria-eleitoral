import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useQualityRecords } from '../api/hooks'
import type { QualityRecord } from '../data/qualityRecords'
import { goodFingers, GOOD_FINGERS_NEEDED, QUALITY_THRESHOLD, QUALITY_VERDICTS, type QualityVerdict } from '../domain/biometrics'
import type { FingerName, Hand } from '../domain/types'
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
import { type AreaLevel, histogram, nfiqCounts, qualityByArea, summarize } from './aggregate'
import { FingerprintImage } from './FingerprintImage'
import { qualityFilter } from './qualityFilter'

const AREA_PAGE_SIZE = 10
const GALLERY_PAGE_SIZE = 12

type Filters = { region: string; state: string; level: AreaLevel; verdict: QualityVerdict | '' }
const NO_FILTERS: Filters = { region: '', state: '', level: 'region', verdict: '' }

const LEVELS: Record<AreaLevel, string> = { region: 'Região', state: 'UF', zone: 'Zona eleitoral' }
const FINGER_NAMES: Record<FingerName, string> = {
  thumb: 'Polegar',
  index: 'Indicador',
  middle: 'Médio',
  ring: 'Anelar',
  little: 'Mínimo',
}
const HAND_NAMES: Record<Hand, string> = { left: 'esquerda', right: 'direita' }
// The verdict's colour: green within the parameters, red to re-enroll. Written out for Tailwind.
const VERDICT_TONE: Record<QualityVerdict, string> = {
  ok: 'bg-success/15 text-success-ink',
  face: 'bg-destructive/10 text-destructive-ink',
  fingerprints: 'bg-destructive/10 text-destructive-ink',
  both: 'bg-destructive/15 text-destructive-ink',
}

const decimal = (value: number | string) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const percent = (value: number | string) => `${decimal(value)}%`
const pageLabels = (type: 'page' | 'first' | 'previous' | 'next' | 'last', number: number | undefined, selected: boolean) =>
  type === 'page'
    ? `${selected ? 'Página' : 'Ir para a página'} ${number}`
    : { first: 'Primeira página', previous: 'Página anterior', next: 'Próxima página', last: 'Última página' }[type]
/** How bad a collection is, to show the worst first: the face and the good fingerprints, each against its threshold. */
const badness = (record: QualityRecord) =>
  Math.max(0, QUALITY_THRESHOLD.face - record.quality.face) + 10 * Math.max(0, GOOD_FINGERS_NEEDED - goodFingers(record.quality))

/**
 * The quality of the biometric collection, apart from the cases: how good the face and the fingerprints captured at
 * each registration are, how the scores spread (histogram), where the collection is worst (by region, state or zone)
 * and the collections themselves, with the mocked pictures as good as their scores. Filters of its own.
 */
export function QualityPage() {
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
  const total = useMemo(() => summarize('total', 'Total', records), [records])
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
          <h1 className="m-0 text-2xl font-bold">Digitais</h1>
          <p className="m-0 text-sm text-muted-foreground">
            A qualidade da coleta biométrica de cada inscrição, pelos limites do sistema original: face a partir de {QUALITY_THRESHOLD.face}
            , digital a partir de {QUALITY_THRESHOLD.finger} e pelo menos {GOOD_FINGERS_NEEDED} digitais boas. Valores e imagens simulados.
          </p>
        </header>

        <div data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Região"
            value={filters.region}
            onChange={(region) => change({ region, state: '' })}
            options={[{ value: '', label: 'Todas' }, ...REGIONS.map((region) => ({ value: region.id, label: region.name }))]}
          />
          <Select
            label="UF"
            value={filters.state}
            onChange={(state) => change({ state })}
            options={[{ value: '', label: 'Todas' }, ...states.map((state) => ({ value: state.id, label: state.abbr }))]}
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
                Totais
              </h2>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Statistic title="Inscrições" value={total.registrations} formatter={(value) => formatNumber(Number(value))} />
                <Statistic title="Dentro dos parâmetros" value={total.withinPercent} formatter={percent} />
                <Statistic title="Qualidade média da face" value={total.faceAverage} formatter={decimal} />
                <Statistic title="Digitais boas por inscrição" value={total.goodFingersAverage} formatter={decimal} suffix="de 10" />
                <Statistic title="NFIQ médio" value={total.nfiqAverage} formatter={decimal} />
              </div>
            </section>

            <section aria-labelledby="histogram-title" data-part="histogram" className="flex flex-col gap-3">
              <div>
                <h2 id="histogram-title" className="m-0 text-lg font-bold">
                  Histograma da qualidade
                </h2>
                <p className="m-0 text-sm text-muted-foreground">
                  A parte das faces e das digitais em cada faixa de pontuação, de 0 a 100. À direita dos limites ({QUALITY_THRESHOLD.finger}{' '}
                  na digital, {QUALITY_THRESHOLD.face} na face), a coleta é boa.
                </p>
              </div>
              <BarChart
                label="Faces e digitais por faixa de pontuação (%)"
                data={bins}
                xKey="range"
                xText="Faixa de pontuação"
                series={[
                  { key: 'face', label: 'Faces', color: 'chart-4' },
                  { key: 'fingerprints', label: 'Digitais', color: 'chart-1' },
                ]}
                height={240}
                formatValue={percent}
                showTableText="Ver como tabela"
                hideTableText="Ver gráfico"
              />
              <div className="grid gap-6 lg:grid-cols-2">
                <BarChart
                  label="Inscrições pelo que a coleta precisa"
                  data={(Object.keys(QUALITY_VERDICTS) as QualityVerdict[]).map((verdict) => ({
                    status: QUALITY_VERDICTS[verdict],
                    registrations: total.verdicts[verdict],
                  }))}
                  xKey="status"
                  xText="Situação da coleta"
                  series={[{ key: 'registrations', label: 'Inscrições', color: 'chart-1' }]}
                  orientation="horizontal"
                  height={200}
                  formatValue={formatNumber}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
                <BarChart
                  label="Digitais pelo NFIQ (1 melhor, 5 pior)"
                  data={nfiq.map((fingerprints, index) => ({ nfiq: `NFIQ ${index + 1}`, fingerprints }))}
                  xKey="nfiq"
                  xText="NFIQ"
                  series={[{ key: 'fingerprints', label: 'Digitais', color: 'chart-2' }]}
                  height={200}
                  formatValue={formatNumber}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
              </div>
            </section>

            <section aria-labelledby="by-area" data-part="areas" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="by-area" className="m-0 text-lg font-bold">
                    Qualidade por {LEVELS[filters.level].toLowerCase()}
                  </h2>
                  <p className="m-0 text-sm text-muted-foreground">Onde a coleta é pior: a maior parte a recadastrar primeiro.</p>
                </div>
                <div className="w-48">
                  <Select
                    label="Ver por"
                    value={filters.level}
                    onChange={(level) => change({ level })}
                    options={(Object.keys(LEVELS) as AreaLevel[]).map((level) => ({ value: level, label: LEVELS[level] }))}
                  />
                </div>
              </div>
              {filters.level !== 'zone' && (
                <BarChart
                  label={`Coletas dentro dos parâmetros e a recadastrar, por ${LEVELS[filters.level].toLowerCase()} (%)`}
                  data={areas.map(({ label, withinPercent, reenrollPercent }) => ({
                    area: label,
                    within: withinPercent,
                    reenroll: reenrollPercent,
                  }))}
                  xKey="area"
                  xText={LEVELS[filters.level]}
                  series={[
                    { key: 'reenroll', label: 'A recadastrar', color: 'chart-5' },
                    { key: 'within', label: 'Dentro dos parâmetros', color: 'chart-2' },
                  ]}
                  stacked
                  orientation="horizontal"
                  height={Math.max(160, areas.length * 26 + 60)}
                  formatValue={percent}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
              )}
              <Table
                caption={`Qualidade da coleta por ${LEVELS[filters.level].toLowerCase()}`}
                size="small"
                containerClassName="max-w-full"
              >
                <thead>
                  <tr>
                    <TableHeadCell scope="col">{LEVELS[filters.level]}</TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      Inscrições
                    </TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      Face média
                    </TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      Digitais boas
                    </TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      NFIQ médio
                    </TableHeadCell>
                    <TableHeadCell scope="col" align="right">
                      A recadastrar
                    </TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {areaRows.map((area) => (
                    <tr key={area.key} data-id={area.key}>
                      <TableCell>{area.label}</TableCell>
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
                  label="Páginas das áreas"
                  getItemLabel={pageLabels}
                />
              )}
            </section>

            <section aria-labelledby="collections" data-part="gallery" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="collections" className="m-0 text-lg font-bold">
                    Coletas
                  </h2>
                  <p className="m-0 text-sm text-muted-foreground">
                    A face e as dez digitais de cada inscrição, a pior primeiro. As imagens são ilustrativas e ficam desfocadas, desbotadas
                    e apagadas conforme a pontuação cai.
                  </p>
                </div>
                <div className="w-56">
                  <Select
                    label="Coleta"
                    value={filters.verdict}
                    onChange={(verdict) => change({ verdict })}
                    options={[
                      { value: '' as const, label: 'Todas' },
                      ...(Object.keys(QUALITY_VERDICTS) as QualityVerdict[]).map((verdict) => ({
                        value: verdict,
                        label: QUALITY_VERDICTS[verdict],
                      })),
                    ]}
                  />
                </div>
              </div>
              <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
                {formatNumber(collections.length)} coletas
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
                  label="Páginas das coletas"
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
            Face {quality.face}
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={`collection-${record.id}`} className="m-0 truncate text-base font-bold">
            {record.name}
          </h3>
          <p className="m-0 text-xs text-muted-foreground">
            {record.zoneLabel}/{record.stateAbbr}
          </p>
          <span className={cn('self-start rounded-full px-2 py-0.5 text-xs font-bold', VERDICT_TONE[record.verdict])}>
            {QUALITY_VERDICTS[record.verdict]}
          </span>
          <p className="m-0 text-xs text-muted-foreground">
            {goodFingers(quality)} de 10 digitais boas ·{' '}
            <Link to={`/casos/${record.caseId}`} className="font-bold text-primary-ink">
              Ver caso <span className="sr-only">de {record.name}</span>
            </Link>
          </p>
        </div>
      </div>
      <ul aria-label={`Digitais de ${record.name}`} className="m-0 grid list-none grid-cols-5 gap-x-1 gap-y-2 p-0">
        {quality.fingers.map(({ hand, finger, score, nfiq }) => {
          const good = score >= QUALITY_THRESHOLD.finger
          return (
            <li key={`${hand}-${finger}`} data-score={score} className="flex flex-col items-center gap-0.5 text-center">
              <FingerprintImage seed={`${record.id}-${hand}-${finger}`} score={score} className="h-12 w-9" />
              <span className="sr-only">
                {FINGER_NAMES[finger]} {HAND_NAMES[hand]}:
              </span>
              <span className={cn('text-xs font-bold tabular-nums', good ? 'text-success-ink' : 'text-destructive-ink')}>{score}</span>
              <span className="text-[0.625rem] text-muted-foreground">NFIQ {nfiq}</span>
              <span className="sr-only">{good ? ', dentro dos parâmetros' : ', abaixo dos parâmetros'}</span>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
