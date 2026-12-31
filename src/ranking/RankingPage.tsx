import { MapPinIcon } from '@phosphor-icons/react'
import { type ReactNode, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { requestMapAction } from '../map/mapAction'
import { useCaseSummaries } from '../api/hooks'
import type { CaseSummary } from '../data/caseSummaries'
import { reviewedCase } from '../domain/cases'
import { FailureChip } from '../layout/FailureChip'
import { formatNumber } from '../lib/format'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { useReviews } from '../store/useReviews'
import { type RankedZone, RankingMap } from './RankingMap'

const TOP = 10

/** The case's code, a link to its page. */
const CaseLink = ({ id }: { id: string }) => (
  <Link to={`/casos/${id}`} className="font-mono text-primary-ink underline">
    {id}
  </Link>
)

/** One ranking: a heading, a line on what it ranks and its table. */
function Ranking({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} data-ranking={id} className="flex flex-col gap-2">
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
  zoneName: string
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
        zoneName: summary.zoneName,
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
      label: `${zone.stateAbbr} · ${zone.zoneName}`,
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
          <h1 className="m-0 text-2xl font-bold">Ranking</h1>
          <p className="m-0 text-sm text-muted-foreground">Os {TOP} primeiros de cada lista, entre todos os casos.</p>
        </header>
        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <Ranking
              id="zone-map"
              title="Mapa das zonas"
              description={`Cada zona com casos é um ponto, do tamanho da quantidade; as ${TOP} primeiras estão numeradas. Clicar num ponto abre a zona no mapa.`}
            >
              <RankingMap zones={points} onSelect={openZone} />
            </Ranking>

            <Ranking id="top-pluralities" title={`Top ${TOP} pluralidades`} description="Os casos com mais inscrições da mesma pessoa.">
              <Table caption={`Os ${TOP} casos com mais inscrições`} size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>Caso</TableHeadCell>
                    <TableHeadCell numeric>Inscrições</TableHeadCell>
                    <TableHeadCell>Falha</TableHeadCell>
                    <TableHeadCell>Zona</TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {largest.map((summary, index) => (
                    <tr key={summary.id}>
                      <TableCell numeric>{index + 1}</TableCell>
                      <TableCell>
                        <CaseLink id={summary.id} />
                      </TableCell>
                      <TableCell numeric>{summary.registrations}</TableCell>
                      <TableCell>{failure(summary)}</TableCell>
                      <TableCell className="text-sm">
                        {summary.stateAbbr} · {summary.zoneName}
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Ranking>

            <Ranking id="reach" title="Abrangência" description="Os casos espalhados por mais UFs e zonas eleitorais.">
              <Table caption="Os casos em mais UFs e zonas" size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>Caso</TableHeadCell>
                    <TableHeadCell numeric>UFs</TableHeadCell>
                    <TableHeadCell numeric>Zonas</TableHeadCell>
                    <TableHeadCell numeric>Inscrições</TableHeadCell>
                    <TableHeadCell>Falha</TableHeadCell>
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
                      <TableCell numeric>{summary.registrations}</TableCell>
                      <TableCell>{failure(summary)}</TableCell>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Ranking>

            <Ranking id="zones" title="Zonas eleitorais" description="As zonas com mais casos (pela zona da primeira inscrição).">
              <Table caption="Zonas eleitorais com mais casos" size="small">
                <thead>
                  <tr>
                    <TableHeadCell numeric>#</TableHeadCell>
                    <TableHeadCell>Zona</TableHeadCell>
                    <TableHeadCell numeric>Casos</TableHeadCell>
                    <TableHeadCell numeric>Pluralidades</TableHeadCell>
                    <TableHeadCell numeric>Inscrições</TableHeadCell>
                    <TableHeadCell>
                      <span className="sr-only">No mapa</span>
                    </TableHeadCell>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((zone, index) => (
                    <tr key={zone.zoneId}>
                      <TableCell numeric>{index + 1}</TableCell>
                      <TableCell className="text-sm">
                        {zone.stateAbbr} · {zone.zoneName}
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
                          Ver no mapa<span className="sr-only">: {zone.zoneName}</span>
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
