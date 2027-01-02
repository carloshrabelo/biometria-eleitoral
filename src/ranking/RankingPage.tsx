import { MapPinIcon } from '@phosphor-icons/react'
import { type ReactNode, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { requestMapAction } from '../map/mapAction'
import { useCaseSummaries } from '../api/hooks'
import type { CaseSummary } from '../data/caseSummaries'
import { reviewedCase } from '../domain/cases'
import { FailureChip } from '../layout/FailureChip'
import { officeName } from '../i18n/places'
import { formatNumber } from '../lib/format'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { useReviews } from '../store/useReviews'
import { type RankedZone, RankingMap } from './RankingMap'

const TOP = 10

/** The zone's name in the current language: "12ª Zona Eleitoral (Cidade)". */
const zoneName = (zone: { zoneNumber: number; municipality: string }) =>
  officeName({ number: zone.zoneNumber, municipality: zone.municipality })

/** The case's code, a link to its page. */
const CaseLink = ({ id }: { id: string }) => (
  <Link data-component="CaseLink" to={`/casos/${id}`} className="font-mono text-primary-ink underline">
    {id}
  </Link>
)

/** One ranking: a heading, a line on what it ranks and its table. */
function Ranking({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section data-component="Ranking" aria-labelledby={id} data-ranking={id} className="flex flex-col gap-2">
      <h2 id={id} className="m-0 text-lg font-bold">
        {title}
      </h2>
      <p className="m-0 text-sm text-muted-foreground">{description}</p>
      {children}
    </section>
  )
}

type ZoneRow = {
  zoneId: string
  zoneNumber: number
  municipality: string
  stateAbbr: string
  coordinate: [number, number]
  cases: number
  registrations: number
  pluralities: number
  topCase: string
}

/**
 * The rankings of the source system's duplicate checks: the largest pluralities, the cases spread over the most zones
 * and states (reach) and the zones with the most cases, among every case; each line leads to the case or to the
 * zone on the map.
 */
export function RankingPage() {
  const { t } = useTranslation('reports')
  const { data, loading } = useCaseSummaries()
  const falseMatches = useReviews((state) => state.falseMatches)

  const { largest, widest, zones, points, topCase } = useMemo(() => {
    const cases = data ?? []
    const largest = [...cases]
      .filter(({ kind }) => kind === 'plurality')
      .sort((a, b) => b.registrations - a.registrations || b.priority - a.priority)
    const widest = [...cases].sort((a, b) => b.states - a.states || b.zones - a.zones || b.priority - a.priority)
    const byZone = new Map<string, ZoneRow>()
    for (const summary of cases) {
      const row = byZone.get(summary.zoneId) ?? {
        zoneId: summary.zoneId,
        zoneNumber: summary.zoneNumber,
        municipality: summary.municipality,
        stateAbbr: summary.stateAbbr,
        coordinate: summary.zoneCoordinate,
        cases: 0,
        registrations: 0,
        pluralities: 0,
        topCase: summary.id,
      }
      row.cases++
      row.registrations += summary.registrations
      if (summary.kind === 'plurality') row.pluralities++
      byZone.set(summary.zoneId, row)
    }
    const zones = [...byZone.values()].sort((a, b) => b.cases - a.cases || b.registrations - a.registrations)
    // Every zone with cases on the map, the first ones numbered as in the table.
    const points = zones.map((zone, index): RankedZone => ({
      zoneId: zone.zoneId,
      stateAbbr: zone.stateAbbr,
      zoneNumber: zone.zoneNumber,
      municipality: zone.municipality,
      lon: zone.coordinate[0],
      lat: zone.coordinate[1],
      cases: zone.cases,
      rank: index < TOP ? index + 1 : undefined,
    }))
    const topCase = new Map(zones.map((zone) => [zone.zoneId, zone.topCase]))
    return { largest: largest.slice(0, TOP), widest: widest.slice(0, TOP), zones: zones.slice(0, TOP), points, topCase }
  }, [data])
  const navigate = useNavigate()
  // A dot on the map opens the zone's most urgent case in the map's Análise, like the table's "Ver no mapa".
  const openZone = useCallback(
    (zoneId: string) => {
      const caseId = topCase.get(zoneId)
      if (!caseId) return
      requestMapAction({ type: 'openCase', caseId })
      void navigate('/mapa')
    },
    [topCase, navigate],
  )

  // The failure after the triage (without the registrations marked as false matches).
  const failure = (summary: CaseSummary) => <FailureChip failure={reviewedCase(summary.facts, falseMatches[summary.id]).failure} />

  return (
    <main data-component="RankingPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 p-4 sm:p-6">
        <header>
          <h1 className="m-0 text-2xl font-bold">{t('ranking.title')}</h1>
          <p className="m-0 text-sm text-muted-foreground">{t('ranking.description', { count: TOP })}</p>
        </header>
        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <Ranking id="zone-map" title={t('ranking.map.title')} description={t('ranking.map.description', { count: TOP })}>
              <RankingMap zones={points} onSelect={openZone} />
            </Ranking>

            <Ranking
              id="top-pluralities"
              title={t('ranking.pluralities.title', { count: TOP })}
              description={t('ranking.pluralities.description')}
            >
              <Table caption={t('ranking.pluralities.caption', { count: TOP })} size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.case')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.registrations')}</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.failure')}</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.zone')}</TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {largest.map((summary, index) => (
                    <tr key={summary.id}>
                      <TableCell numeric>{index + 1}</TableCell>
                      <TableCell>
                        <CaseLink id={summary.id} />
                      </TableCell>
                      <TableCell numeric>{formatNumber(summary.registrations)}</TableCell>
                      <TableCell>{failure(summary)}</TableCell>
                      <TableCell className="text-sm">
                        {summary.stateAbbr} · {zoneName(summary)}
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Ranking>

            <Ranking id="reach" title={t('ranking.reach.title')} description={t('ranking.reach.description')}>
              <Table caption={t('ranking.reach.caption')} size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.case')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.states')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.zones')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.registrations')}</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.failure')}</TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {widest.map((summary, index) => (
                    <tr key={summary.id}>
                      <TableCell numeric>{index + 1}</TableCell>
                      <TableCell>
                        <CaseLink id={summary.id} />
                      </TableCell>
                      <TableCell numeric>{summary.states}</TableCell>
                      <TableCell numeric>{summary.zones}</TableCell>
                      <TableCell numeric>{formatNumber(summary.registrations)}</TableCell>
                      <TableCell>{failure(summary)}</TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Ranking>

            <Ranking id="zones" title={t('ranking.zones.title')} description={t('ranking.zones.description')}>
              <Table caption={t('ranking.zones.caption')} size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>{t('ranking.columns.zone')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.cases')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.pluralities')}</TableHeadCell>
                    <TableHeadCell numeric>{t('ranking.columns.registrations')}</TableHeadCell>
                    <TableHeadCell>
                      <span className="sr-only">{t('ranking.columns.onMap')}</span>
                    </TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((zone, index) => (
                    <tr key={zone.zoneId}>
                      <TableCell numeric>{index + 1}</TableCell>
                      <TableCell className="text-sm">
                        {zone.stateAbbr} · {zoneName(zone)}
                      </TableCell>
                      <TableCell numeric>{formatNumber(zone.cases)}</TableCell>
                      <TableCell numeric>{formatNumber(zone.pluralities)}</TableCell>
                      <TableCell numeric>{formatNumber(zone.registrations)}</TableCell>
                      <TableCell>
                        {/* Opens the zone's most urgent case in the Análise. */}
                        <Link
                          to="/mapa"
                          onClick={() => requestMapAction({ type: 'openCase', caseId: zone.topCase })}
                          className="inline-flex items-center gap-1 text-sm font-bold text-primary-ink underline"
                        >
                          <MapPinIcon weight="bold" aria-hidden="true" />
                          {t('ranking.viewOnMap')}
                          <span className="sr-only">: {zoneName(zone)}</span>
                        </Link>
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Ranking>
          </>
        )}
      </div>
    </main>
  )
}
