import { useMemo } from 'react'
import { useCaseSummaries } from '../api/hooks'
import {
  type CaseOutcome,
  FAILURES,
  type FailureKind,
  FALSE_MATCH,
  PRIORITY_LEVELS,
  type PriorityLevel,
  priorityLevel,
  reviewedCase,
} from '../domain/cases'
import type { VoterStatus } from '../data/schema'
import { formatNumber } from '../lib/format'
import { BarChart } from '../puniui/components/ui/chart/bar-chart'
import { DonutChart } from '../puniui/components/ui/chart/donut-chart'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Statistic } from '../puniui/components/ui/statistic'
import { REVIEW_STATUSES, type ReviewStatus, statusOf, useReviews } from '../store/useReviews'

/** The side border of each outcome's number: the same colours as the cards in the Análise. */
const OUTCOME_BORDERS: Record<CaseOutcome, string> = {
  fraud: 'border-destructive',
  reenrollment: 'border-warning',
  system: 'border-info',
  falseMatch: 'border-border',
}
const OUTCOMES: CaseOutcome[] = ['fraud', 'reenrollment', 'system', 'falseMatch']
const VOTER_STATUSES: Record<VoterStatus, string> = {
  REGULAR: 'Regular',
  CANCELED: 'Cancelado',
  SUSPENDED: 'Suspenso',
  RELEASED: 'Liberado',
  NOT_RELEASED: 'Não liberado',
}
const TRIAGE_COLORS = { pending: 'muted', confirmed: 'destructive', systemError: 'chart-2', dismissed: 'success' } as const

/**
 * The summary of the duplicate checks: how many cases and registrations, the cases by failure and priority (after the
 * triage), where the triage stands and the status of the registrations. Every case: the map's filters stay on the map.
 */
export function SummaryPage() {
  const { data, loading } = useCaseSummaries()
  const reviews = useReviews((state) => state.reviews)
  const falseMatches = useReviews((state) => state.falseMatches)

  const numbers = useMemo(() => {
    const cases = data ?? []
    const byOutcome = Object.fromEntries(OUTCOMES.map((outcome) => [outcome, 0])) as Record<CaseOutcome, number>
    const byPriority: Record<PriorityLevel, number> = { high: 0, medium: 0, low: 0 }
    const byTriage = Object.fromEntries(Object.keys(REVIEW_STATUSES).map((status) => [status, 0])) as Record<ReviewStatus, number>
    const byVoterStatus = Object.fromEntries(Object.keys(VOTER_STATUSES).map((status) => [status, 0])) as Record<VoterStatus, number>
    let registrations = 0
    let pluralities = 0
    let severalActive = 0
    for (const summary of cases) {
      const { failure, priority } = reviewedCase(summary.facts, falseMatches[summary.id])
      byOutcome[failure]++
      if (failure !== 'falseMatch') byPriority[priorityLevel(priority)]++
      byTriage[statusOf(reviews, summary.id)]++
      registrations += summary.registrations
      if (summary.kind === 'plurality') pluralities++
      for (const { status } of summary.facts) byVoterStatus[status]++
      if (summary.facts.filter(({ status }) => status === 'REGULAR').length > 1) severalActive++
    }
    return { cases: cases.length, registrations, pluralities, severalActive, byOutcome, byPriority, byTriage, byVoterStatus }
  }, [data, reviews, falseMatches])

  // The similarity of every registration to its case's first one.
  const biometrics = useMemo(() => {
    const cases = data ?? []
    const byFailure = Object.fromEntries(
      (['system', 'reenrollment', 'fraud'] as const).map((failure) => [failure, { count: 0, score: 0, face: 0 }]),
    ) as Record<FailureKind, { count: number; score: number; face: number }>
    const matched = Array.from({ length: 11 }, () => 0)
    let compared = 0
    let scoreSum = 0
    let matchedSum = 0
    for (const summary of cases) {
      for (const { failure, score, matched: fingers, face } of summary.similarities) {
        compared++
        scoreSum += score
        matchedSum += fingers
        matched[fingers]++
        byFailure[failure].count++
        byFailure[failure].score += score
        byFailure[failure].face += face
      }
    }
    const average = (sum: number, count: number) => (count ? Math.round((10 * sum) / count) / 10 : 0)
    return {
      compared,
      scoreAverage: average(scoreSum, compared),
      matchedAverage: average(matchedSum, compared),
      matched,
      byFailure: (Object.keys(byFailure) as FailureKind[]).map((failure) => ({
        failure: FAILURES[failure].short,
        fingerprints: average(byFailure[failure].score, byFailure[failure].count),
        face: average(byFailure[failure].face, byFailure[failure].count),
      })),
    }
  }, [data])

  const format = (value: number | string) => formatNumber(Number(value))
  const decimal = (value: number | string) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  const reviewed = numbers.cases - numbers.byTriage.pending

  return (
    <main data-component="SummaryPage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
        <header>
          <h1 className="m-0 text-2xl font-bold">Resumo</h1>
          <p className="m-0 text-sm text-muted-foreground">Todos os casos de duplicidade e pluralidade.</p>
        </header>

        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            <section aria-label="Totais" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Statistic title="Casos" value={numbers.cases} formatter={format} />
              <Statistic title="Inscrições envolvidas" value={numbers.registrations} formatter={format} />
              <Statistic title="Duplicidades" value={numbers.cases - numbers.pluralities} formatter={format} />
              <Statistic title="Pluralidades" value={numbers.pluralities} formatter={format} />
            </section>

            <section aria-labelledby="by-failure" className="flex flex-col gap-3">
              <h2 id="by-failure" className="m-0 text-lg font-bold">
                Casos por falha
              </h2>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {OUTCOMES.map((outcome) => (
                  <div
                    key={outcome}
                    data-outcome={outcome}
                    className={`rounded-r-2xl border-l-4 bg-card px-4 py-3 ${OUTCOME_BORDERS[outcome]}`}
                  >
                    <Statistic
                      title={outcome === 'falseMatch' ? FALSE_MATCH.label : FAILURES[outcome].label}
                      value={numbers.byOutcome[outcome]}
                      formatter={format}
                    />
                  </div>
                ))}
              </div>
              <p className="m-0 text-sm text-muted-foreground">
                Prioridade:{' '}
                {(Object.keys(PRIORITY_LEVELS) as PriorityLevel[])
                  .map((level) => `${PRIORITY_LEVELS[level].toLowerCase()} ${formatNumber(numbers.byPriority[level])}`)
                  .join(' · ')}
              </p>
            </section>

            {/* The similarity: how much each registration looks like the first one of its case (what joined them). */}
            <section aria-labelledby="similarity" data-part="similarity" className="flex flex-col gap-3">
              <div>
                <h2 id="similarity" className="m-0 text-lg font-bold">
                  Semelhança nas conciliações
                </h2>
                <p className="m-0 text-sm text-muted-foreground">
                  Quanto cada inscrição se parece com a primeira do caso, dedo a dedo e na face. Valores simulados, coerentes com o tipo de
                  falha: num indício de fraude as digitais batem, mas o rosto não. A qualidade da coleta fica na página Digitais.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Statistic title="Inscrições comparadas" value={biometrics.compared} formatter={format} />
                <Statistic title="Semelhança média das digitais" value={biometrics.scoreAverage} formatter={decimal} />
                <Statistic title="Dedos que bateram" value={biometrics.matchedAverage} formatter={decimal} suffix="de 10" />
                <Statistic
                  title="Face, nos indícios de fraude"
                  value={biometrics.byFailure.find(({ failure }) => failure === FAILURES.fraud.short)?.face ?? 0}
                  formatter={decimal}
                />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <BarChart
                  label="Semelhança média das digitais e da face, por tipo de falha"
                  data={biometrics.byFailure}
                  xKey="failure"
                  xText="Falha"
                  series={[
                    { key: 'fingerprints', label: 'Digitais', color: 'chart-1' },
                    { key: 'face', label: 'Face', color: 'chart-4' },
                  ]}
                  height={220}
                  formatValue={(value) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
                <BarChart
                  label="Inscrições pelo número de dedos que bateram"
                  data={biometrics.matched.map((registrations, fingers) => ({ fingers: String(fingers), registrations }))}
                  xKey="fingers"
                  xText="Dedos que bateram"
                  series={[{ key: 'registrations', label: 'Inscrições', color: 'chart-3' }]}
                  height={220}
                  formatValue={formatNumber}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <section aria-labelledby="triage" className="flex flex-col items-center gap-3">
                <h2 id="triage" className="m-0 self-start text-lg font-bold">
                  Triagem: analisados {formatNumber(reviewed)} de {formatNumber(numbers.cases)}
                </h2>
                <DonutChart
                  label="Casos pela situação da triagem"
                  size={200}
                  data={(Object.keys(REVIEW_STATUSES) as ReviewStatus[]).map((status) => ({
                    label: REVIEW_STATUSES[status],
                    value: numbers.byTriage[status],
                    color: TRIAGE_COLORS[status],
                  }))}
                  formatValue={formatNumber}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                  tableHeaders={['Situação', 'Casos', '%']}
                />
              </section>

              {/* The registrations' status (the "Situação Cadastral" of the source system). */}
              <section aria-labelledby="voter-status" className="flex flex-col gap-3">
                <h2 id="voter-status" className="m-0 text-lg font-bold">
                  Situação cadastral
                </h2>
                <p className="m-0 text-sm text-muted-foreground">
                  {formatNumber(numbers.severalActive)} casos têm mais de uma inscrição regular.
                </p>
                <BarChart
                  label="Inscrições dos casos pela situação cadastral"
                  data={(Object.keys(VOTER_STATUSES) as VoterStatus[]).map((status) => ({
                    status: VOTER_STATUSES[status],
                    registrations: numbers.byVoterStatus[status],
                  }))}
                  xKey="status"
                  xText="Situação"
                  series={[{ key: 'registrations', label: 'Inscrições', color: 'chart-1' }]}
                  orientation="horizontal"
                  height={220}
                  formatValue={formatNumber}
                  showTableText="Ver como tabela"
                  hideTableText="Ver gráfico"
                />
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
