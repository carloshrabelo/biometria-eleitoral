import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useCaseSummaries } from '../api/hooks'
import type { CaseSummary } from '../data/caseSummaries'
import { FAILURES, FALSE_MATCH, type FailureKind, PRIORITY_LEVELS, priorityLevel, reviewedCase } from '../domain/cases'
import { download, toCsv } from '../domain/csv'
import { FailureChip, PriorityLabel } from '../layout/FailureChip'
import { FailureSelect } from '../layout/FailureSelect'
import { usePageFilters } from '../store/usePageFilters'
import { STATES } from '../map/drillDown'
import { Button } from '../puniui/components/ui/button'
import { Pagination } from '../puniui/components/ui/pagination'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { TextField } from '../puniui/components/ui/text-field'
import { REVIEW_STATUSES, type ReviewStatus, statusOf, useReviews } from '../store/useReviews'
import { ReviewChip } from './ReviewChip'

const PAGE_SIZE = 25

type Filters = { search: string; state: string; failures: FailureKind[]; status: ReviewStatus | ''; spread: '' | 'several' }
const NO_FILTERS: Filters = { search: '', state: '', failures: [], status: '', spread: '' }

const matches = (summary: CaseSummary, status: ReviewStatus, { search, state, spread, ...rest }: Filters) => {
  const text = search.trim().toLowerCase()
  return (
    (!state || summary.stateAbbr === state) &&
    (!rest.status || status === rest.status) &&
    (!spread || summary.zones > 1) &&
    (!text ||
      summary.id.toLowerCase().includes(text) ||
      summary.voterIds.some((id) => id.includes(text)) ||
      summary.names.some((name) => name.toLowerCase().includes(text)) ||
      summary.zoneName.toLowerCase().includes(text))
  )
}

/**
 * The triage of the cases: every case, the most urgent first, with its failure, where it is and where its review
 * stands. Filters of its own (not the map's) narrow the list, and the list goes out as CSV.
 */
export function CasesPage() {
  const { data, loading } = useCaseSummaries()
  const reviews = useReviews((state) => state.reviews)
  // The page's own filters (not the map's), kept for the next visit.
  const [filters, setFilters] = usePageFilters('cases', NO_FILTERS)
  const [page, setPage] = useState(1)
  const change = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  const all = useMemo(() => data ?? [], [data])
  const falseMatches = useReviews((state) => state.falseMatches)
  // Each case after the triage (without its false matches), the most urgent first.
  const shown = useMemo(
    () =>
      all
        .filter((summary) => matches(summary, statusOf(reviews, summary.id), filters))
        .map((summary) => ({ ...summary, ...reviewedCase(summary.facts, falseMatches[summary.id]) }))
        // The failure after the triage: a case left with only false matches has none to filter by.
        .filter(({ failure }) => !filters.failures.length || filters.failures.some((chosen) => chosen === failure))
        .sort((a, b) => b.priority - a.priority),
    [all, reviews, filters, falseMatches],
  )
  const reviewed = all.filter(({ id }) => statusOf(reviews, id) !== 'pending').length
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const exportCsv = () =>
    download(
      'casos.csv',
      toCsv(
        ['Caso', 'Tipo', 'Falha', 'Prioridade', 'Pontos', 'UF', 'Zona', 'Inscrições', 'Zonas', 'Situação', 'Nota'],
        shown.map((summary) => [
          summary.id,
          summary.kind === 'plurality' ? 'Pluralidade' : 'Duplicidade',
          summary.failure === 'falseMatch' ? FALSE_MATCH.label : FAILURES[summary.failure].label,
          PRIORITY_LEVELS[priorityLevel(summary.priority)],
          summary.priority,
          summary.stateAbbr,
          summary.zoneName,
          summary.registrations,
          summary.zones,
          REVIEW_STATUSES[statusOf(reviews, summary.id)],
          reviews[summary.id]?.note ?? '',
        ]),
      ),
    )

  return (
    <main data-component="CasesPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:p-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-2xl font-bold">Casos</h1>
            <p data-part="progress" className="m-0 text-sm text-muted-foreground">
              {loading && !data
                ? 'Buscando os casos…'
                : `Analisados ${reviewed.toLocaleString('pt-BR')} de ${all.length.toLocaleString('pt-BR')}`}
            </p>
          </div>
          <Button variant="secondary" startIcon={<DownloadSimpleIcon weight="bold" />} disabled={!shown.length} onClick={exportCsv}>
            Exportar CSV
          </Button>
        </header>

        <section aria-label="Filtros dos casos" data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label="Buscar"
            placeholder="Caso, nome, título ou zona"
            value={filters.search}
            onChange={(event) => change({ search: event.target.value })}
            className="sm:col-span-2 lg:col-span-1"
          />
          <FailureSelect value={filters.failures} onChange={(failures) => change({ failures })} />
          <Select
            label="UF"
            value={filters.state}
            onChange={(state) => change({ state })}
            options={[
              { value: '', label: 'Todas' },
              ...STATES.map((state) => ({ value: state.abbr, label: state.abbr })).sort((a, b) => a.label.localeCompare(b.label)),
            ]}
          />
          <Select
            label="Situação"
            value={filters.status}
            onChange={(status) => change({ status })}
            options={[
              { value: '' as const, label: 'Todas' },
              ...Object.entries(REVIEW_STATUSES).map(([value, label]) => ({ value: value as ReviewStatus, label })),
            ]}
          />
          <Select
            label="Zonas"
            value={filters.spread}
            onChange={(spread) => change({ spread })}
            options={[
              { value: '' as const, label: 'Todos os casos' },
              { value: 'several' as const, label: 'Em mais de uma zona' },
            ]}
          />
        </section>

        <p aria-live="polite" className="m-0 text-sm text-muted-foreground">
          {data && `${shown.length.toLocaleString('pt-BR')} ${shown.length === 1 ? 'caso' : 'casos'}`}
        </p>

        {loading && !data ? (
          <div data-part="loading" className="flex flex-col gap-2" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : (
          <Table caption="Casos, do mais urgente ao menos urgente" size="small">
            <thead>
              <tr>
                <TableHeadCell>Caso</TableHeadCell>
                <TableHeadCell>Falha</TableHeadCell>
                <TableHeadCell>Prioridade</TableHeadCell>
                <TableHeadCell>Zona</TableHeadCell>
                <TableHeadCell numeric>Inscrições</TableHeadCell>
                <TableHeadCell numeric>Zonas</TableHeadCell>
                <TableHeadCell>Situação</TableHeadCell>
              </tr>
            </thead>
            <tbody>
              {rows.map((summary) => (
                <tr key={summary.id}>
                  <TableCell>
                    <Link to={`/casos/${summary.id}`} className="font-mono text-primary-ink underline">
                      {summary.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <FailureChip failure={summary.failure} />
                  </TableCell>
                  <TableCell className="text-sm">
                    <PriorityLabel priority={summary.priority} />
                  </TableCell>
                  <TableCell className="text-sm">
                    {summary.stateAbbr} · {summary.zoneName}
                  </TableCell>
                  <TableCell numeric>{summary.registrations}</TableCell>
                  <TableCell numeric>{summary.zones}</TableCell>
                  <TableCell>
                    <ReviewChip status={statusOf(reviews, summary.id)} />
                  </TableCell>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Nenhum caso com esses filtros.
                  </TableCell>
                </tr>
              )}
            </tbody>
          </Table>
        )}

        {pages > 1 && (
          <Pagination
            className="self-center"
            count={pages}
            page={current}
            onChange={setPage}
            label="Páginas dos casos"
            getItemLabel={(type, number, selected) =>
              type === 'page'
                ? `${selected ? 'Página' : 'Ir para a página'} ${number}`
                : { first: 'Primeira página', previous: 'Página anterior', next: 'Próxima página', last: 'Última página' }[type]
            }
          />
        )}
      </div>
    </main>
  )
}
