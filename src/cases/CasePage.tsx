import { ArrowLeftIcon, MapPinIcon } from '@phosphor-icons/react'
import { type ReactNode, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { requestMapAction } from '../map/mapAction'
import { useCase } from '../api/hooks'
import type { AnalysisRegistration } from '../domain/types'
import { goodFingers, matchedFingers, QUALITY_VERDICTS, qualityVerdict, similarityScore } from '../domain/biometrics'
import { FAILURES, FALSE_MATCH, reviewedCase } from '../domain/cases'
import { Checkbox } from '../puniui/components/ui/checkbox'
import { FailureChip, PriorityLabel } from '../layout/FailureChip'
import { VoterStatusChip } from '../layout/VoterStatusChip'
import { formatVoterId } from '../lib/format'
import { Avatar } from '../puniui/components/ui/avatar'
import { Button } from '../puniui/components/ui/button'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { TextField } from '../puniui/components/ui/text-field'
import { REVIEW_STATUSES, type ReviewStatus, useReviews } from '../store/useReviews'
import { ReviewChip } from './ReviewChip'

/** What the case rules read from a registration of the Análise's shape. */
const toFacts = (registration: AnalysisRegistration) => ({
  name: registration.name,
  voterId: registration.voterId,
  status: registration.status,
  zoneId: registration.zoneId,
})

/** The rows of the comparison: each field of the registrations, the text compared and what is shown. */
const FIELDS: {
  label: string
  value: (registration: AnalysisRegistration) => string
  show?: (registration: AnalysisRegistration) => ReactNode
  /** Measures, not identity data: not marked when they differ from the reference. */
  measure?: boolean
}[] = [
  { label: 'Nome', value: (r) => r.name },
  { label: 'Nº do título', value: (r) => r.voterId, show: (r) => <span className="tabular-nums">{formatVoterId(r.voterId)}</span> },
  { label: 'Nascimento', value: (r) => r.birthDate ?? '' },
  { label: 'Sexo', value: (r) => r.sex ?? '' },
  { label: 'UF', value: (r) => r.stateAbbr },
  { label: 'Município', value: (r) => r.municipality },
  { label: 'Zona', value: (r) => r.zoneLabel },
  { label: 'Status', value: (r) => r.status, show: (r) => <VoterStatusChip status={r.status} /> },
  { label: 'Falha', value: (r) => r.failure ?? '', show: (r) => (r.failure ? FAILURES[r.failure].label : 'Referência'), measure: true },
  // The collection quality of each registration (the reference's too).
  {
    label: 'Qualidade da coleta',
    value: (r) => qualityVerdict(r.quality),
    show: (r) => {
      const verdict = qualityVerdict(r.quality)
      return <span className={verdict === 'ok' ? 'text-success-ink' : 'font-bold text-destructive-ink'}>{QUALITY_VERDICTS[verdict]}</span>
    },
    measure: true,
  },
  { label: 'Qualidade da face', value: (r) => String(r.quality.face), measure: true },
  { label: 'Digitais boas', value: (r) => `${goodFingers(r.quality)} de 10`, measure: true },
  // The similarity to the reference, from the second registration on (simulated).
  {
    label: 'Semelhança',
    value: (r) => (r.similarity ? String(similarityScore(r.similarity)) : ''),
    show: (r) => (r.similarity ? `${similarityScore(r.similarity)} · ${matchedFingers(r.similarity)} de 10 dedos` : 'Referência'),
    measure: true,
  },
  {
    label: 'Semelhança da face',
    value: (r) => (r.similarity ? String(r.similarity.face) : ''),
    show: (r) => (r.similarity ? r.similarity.face : 'Referência'),
    measure: true,
  },
]

/**
 * One case: its registrations side by side, with the fields that differ from the first one marked, and its review
 * (status and note), which the triage list reads.
 */
export function CasePage() {
  const { caseId } = useParams()
  const { data, loading } = useCase(caseId)

  return (
    <main data-component="CasePage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:p-6">
        <Link to="/casos" className="inline-flex items-center gap-1 self-start text-sm font-bold text-primary-ink underline">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> Casos
        </Link>
        {loading || data === undefined ? (
          loading ? (
            <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
              <Skeleton className="h-8 w-72 rounded-md" />
              <Skeleton className="h-96 rounded-xl" />
            </div>
          ) : (
            <p className="m-0">Caso não encontrado.</p>
          )
        ) : (
          <CaseDetails data={data} />
        )}
      </div>
    </main>
  )
}

function CaseDetails({ data: { case: theCase, zone } }: { data: NonNullable<ReturnType<typeof useCase>['data']> }) {
  const [first] = theCase.registrations
  const goTo = useNavigate()
  const marked = useReviews((state) => state.falseMatches[theCase.id])
  const markFalseMatch = useReviews((state) => state.markFalseMatch)
  const reviewed = reviewedCase(theCase.registrations.map(toFacts), marked)
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-bold">
            {theCase.registrations.length > 2 ? 'Pluralidade' : 'Duplicidade'} <span className="font-mono">{theCase.id}</span>
          </h1>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <FailureChip failure={reviewed.failure} />
            {reviewed.failure !== 'falseMatch' && <PriorityLabel priority={reviewed.priority} />}
            <span>· {zone.name}</span>
          </p>
        </div>
        {/* Leaves the map an action (open this case) and goes there; the map runs it and removes it. */}
        <Button
          variant="secondary"
          startIcon={<MapPinIcon weight="bold" />}
          onClick={() => {
            requestMapAction({ type: 'openCase', caseId: theCase.id })
            void goTo('/mapa')
          }}
        >
          Ver no mapa
        </Button>
      </header>

      {/* The frame is positioned so the screen-reader-only texts in the cells stay inside it (they are absolute and would
          widen the page); the field names stay on the left while it scrolls sideways. */}
      <Table
        caption="Inscrições do caso lado a lado"
        showCaption
        size="small"
        containerClassName="relative max-w-full"
        className="[&_th[scope=row]]:sticky [&_th[scope=row]]:left-0 [&_th[scope=row]]:z-10 [&_th[scope=row]]:bg-card"
      >
        <thead>
          <tr>
            <TableHeadCell>
              <span className="sr-only">Campo</span>
            </TableHeadCell>
            {theCase.registrations.map((registration, position) => (
              <TableHeadCell key={registration.id}>
                <span className="flex items-center gap-2">
                  <Avatar name={registration.name} src={registration.photo} size="small" />
                  {position === 0 ? 'Inscrição de referência' : `Inscrição ${position + 1}`}
                </span>
                {/* The analyst marks a registration whose biometrics matched another person: it leaves the case's failure. */}
                {position > 0 && (
                  <Checkbox
                    size="small"
                    className="mt-1 text-sm font-normal"
                    label="Falso duplicado"
                    aria-label={`Inscrição ${position + 1}: falso duplicado`}
                    checked={marked?.includes(position) ?? false}
                    onChange={(checked) => markFalseMatch(theCase.id, position, checked)}
                  />
                )}
              </TableHeadCell>
            ))}
          </tr>
        </thead>
        <tbody>
          {FIELDS.map(({ label, value, show, measure }) => (
            <tr key={label}>
              <TableHeadCell scope="row">{label}</TableHeadCell>
              {theCase.registrations.map((registration, position) => {
                const differs = position > 0 && !measure && value(registration) !== value(first)
                return (
                  <TableCell
                    key={registration.id}
                    data-differs={differs || undefined}
                    className={differs ? 'bg-warning/25 font-bold' : undefined}
                  >
                    {label === 'Falha' && marked?.includes(position)
                      ? FALSE_MATCH.label
                      : show
                        ? show(registration)
                        : value(registration) || '—'}
                    {differs && <span className="sr-only"> (diferente da referência)</span>}
                  </TableCell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </Table>

      <ReviewForm caseId={theCase.id} />
    </>
  )
}

/** The case's review: its status in the triage and a note. */
function ReviewForm({ caseId }: { caseId: string }) {
  const saved = useReviews((state) => state.reviews[caseId])
  const review = useReviews((state) => state.review)
  const [status, setStatus] = useState<ReviewStatus>(saved?.status ?? 'pending')
  const [note, setNote] = useState(saved?.note ?? '')
  const [message, setMessage] = useState('')
  const changed = status !== (saved?.status ?? 'pending') || note !== (saved?.note ?? '')

  return (
    <section aria-labelledby="review-title" data-part="review" className="flex flex-col gap-3 rounded-2xl border-2 border-border p-4">
      <h2 id="review-title" className="m-0 flex items-center gap-2 text-lg font-bold">
        Triagem <ReviewChip status={saved?.status ?? 'pending'} />
      </h2>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          review(caseId, { status, note })
          setMessage('Triagem salva.')
        }}
      >
        <Select
          label="Situação"
          value={status}
          onChange={(value) => {
            setStatus(value)
            setMessage('')
          }}
          options={Object.entries(REVIEW_STATUSES).map(([value, label]) => ({ value: value as ReviewStatus, label }))}
          className="sm:max-w-xs"
        />
        <TextField
          multiline
          rows={3}
          label="Nota"
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setMessage('')
          }}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!changed}>
            Salvar triagem
          </Button>
          <output className="text-sm text-muted-foreground">{message}</output>
        </div>
      </form>
    </section>
  )
}
