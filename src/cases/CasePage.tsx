import { ArrowLeftIcon, MapPinIcon } from '@phosphor-icons/react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { requestMapAction } from '../map/mapAction'
import { useCase } from '../api/hooks'
import type { AnalysisRegistration } from '../domain/types'
import { goodFingers, matchedFingers, qualityVerdict, qualityVerdictLabel, similarityScore } from '../domain/biometrics'
import { failureLabel, outcomeLabel, reviewedCase } from '../domain/cases'
import i18n from '../i18n'
import { placeName } from '../i18n/places'
import { Checkbox } from '../puniui/components/ui/checkbox'
import { FailureChip, PriorityLabel } from '../layout/FailureChip'
import { VoterStatusChip } from '../layout/VoterStatusChip'
import { formatNumber, formatVoterId } from '../lib/format'
import { Avatar } from '../puniui/components/ui/avatar'
import { Button } from '../puniui/components/ui/button'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Table, TableCell, TableHeadCell } from '../puniui/components/ui/table'
import { TextField } from '../puniui/components/ui/text-field'
import { REVIEW_ORDER, reviewLabel, type ReviewStatus, useReviews } from '../store/useReviews'
import { ReviewChip } from './ReviewChip'
import type pt from '../i18n/locales/pt/cases'
import { currentLocale } from '../i18n'

/** What the case rules read from a registration of the Análise's shape. */
const toFacts = (registration: AnalysisRegistration) => ({
  name: registration.name,
  voterId: registration.voterId,
  status: registration.status,
  zoneId: registration.zoneId,
})

/** The rows of the comparison: each field of the registrations (its name in cases:case.fields), the text compared and what is shown. */
const FIELDS: {
  key: keyof typeof pt.case.fields
  value: (registration: AnalysisRegistration) => string
  show?: (registration: AnalysisRegistration) => ReactNode
  /** Measures, not identity data: not marked when they differ from the reference. */
  measure?: boolean
}[] = [
  { key: 'name', value: (r) => r.name },
  { key: 'voterId', value: (r) => r.voterId, show: (r) => <span className="tabular-nums">{formatVoterId(r.voterId)}</span> },
  {
    key: 'birthDate',
    value: (r) => r.birthDate ?? '',
    // The ISO date shown in the language's format (UTC, so the day does not shift).
    show: (r) => (r.birthDate ? new Date(r.birthDate).toLocaleDateString(currentLocale(), { timeZone: 'UTC' }) : ''),
  },
  { key: 'sex', value: (r) => r.sex ?? '', show: (r) => (r.sex ? i18n.t(`cases:case.sex.${r.sex}`) : '') },
  { key: 'state', value: (r) => r.stateAbbr },
  { key: 'municipality', value: (r) => r.municipality },
  { key: 'zone', value: (r) => (r.zoneNumber === undefined ? '' : i18n.t('common:zone', { number: r.zoneNumber })) },
  { key: 'status', value: (r) => r.status, show: (r) => <VoterStatusChip status={r.status} /> },
  {
    key: 'failure',
    value: (r) => r.failure ?? '',
    show: (r) => (r.failure ? failureLabel(r.failure) : i18n.t('cases:case.referenceValue')),
    measure: true,
  },
  // The collection quality of each registration (the reference's too).
  {
    key: 'quality',
    value: (r) => qualityVerdict(r.quality),
    show: (r) => {
      const verdict = qualityVerdict(r.quality)
      return (
        <span className={verdict === 'ok' ? 'text-success-ink' : 'font-bold text-destructive-ink'}>{qualityVerdictLabel(verdict)}</span>
      )
    },
    measure: true,
  },
  { key: 'faceQuality', value: (r) => formatNumber(r.quality.face), measure: true },
  { key: 'goodFingers', value: (r) => i18n.t('cases:case.goodFingers', { good: goodFingers(r.quality) }), measure: true },
  // The similarity to the reference, from the second registration on (simulated).
  {
    key: 'similarity',
    value: (r) => (r.similarity ? String(similarityScore(r.similarity)) : ''),
    show: (r) =>
      r.similarity
        ? i18n.t('cases:case.similarity', { score: formatNumber(similarityScore(r.similarity)), matched: matchedFingers(r.similarity) })
        : i18n.t('cases:case.referenceValue'),
    measure: true,
  },
  {
    key: 'faceSimilarity',
    value: (r) => (r.similarity ? String(r.similarity.face) : ''),
    show: (r) => (r.similarity ? formatNumber(r.similarity.face) : i18n.t('cases:case.referenceValue')),
    measure: true,
  },
]

/**
 * One case: its registrations side by side, with the fields that differ from the first one marked, and its review
 * (status and note), which the triage list reads.
 */
export function CasePage() {
  const { t } = useTranslation('cases')
  const { caseId } = useParams()
  const { data, loading } = useCase(caseId)

  return (
    <main data-component="CasePage" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:p-6">
        <Link to="/casos" className="inline-flex items-center gap-1 self-start text-sm font-bold text-primary-ink underline">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> {t('case.back')}
        </Link>
        {loading || data === undefined ? (
          loading ? (
            <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
              <Skeleton className="h-8 w-72 rounded-md" />
              <Skeleton className="h-96 rounded-xl" />
            </div>
          ) : (
            <p className="m-0">{t('case.notFound')}</p>
          )
        ) : (
          <CaseDetails data={data} />
        )}
      </div>
    </main>
  )
}

function CaseDetails({ data: { case: theCase, zone } }: { data: NonNullable<ReturnType<typeof useCase>['data']> }) {
  const { t } = useTranslation('cases')
  const [first] = theCase.registrations
  const goTo = useNavigate()
  const marked = useReviews((state) => state.falseMatches[theCase.id])
  const markFalseMatch = useReviews((state) => state.markFalseMatch)
  const reviewed = reviewedCase(theCase.registrations.map(toFacts), marked)
  return (
    // A wrapper that adds no box: the details are parts of the page.
    <div data-component="CaseDetails" className="contents">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-bold">
            {t(theCase.registrations.length > 2 ? 'kind.plurality' : 'kind.duplicate')} <span className="font-mono">{theCase.id}</span>
          </h1>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <FailureChip failure={reviewed.failure} />
            {reviewed.failure !== 'falseMatch' && <PriorityLabel priority={reviewed.priority} />}
            <span>· {placeName(zone)}</span>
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
          {t('case.seeOnMap')}
        </Button>
      </header>

      {/* The frame is positioned so the screen-reader-only texts in the cells stay inside it (they are absolute and would
          widen the page); the field names stay on the left while it scrolls sideways. */}
      <Table
        caption={t('case.caption')}
        showCaption
        size="small"
        containerClassName="relative max-w-full"
        className="[&_th[scope=row]]:sticky [&_th[scope=row]]:left-0 [&_th[scope=row]]:z-10 [&_th[scope=row]]:bg-card"
      >
        <thead>
          <tr>
            <TableHeadCell>
              <span className="sr-only">{t('case.field')}</span>
            </TableHeadCell>
            {theCase.registrations.map((registration, position) => (
              <TableHeadCell key={registration.id}>
                <span className="flex items-center gap-2">
                  <Avatar name={registration.name} src={registration.photo} size="small" />
                  {position === 0 ? t('case.reference') : t('case.registration', { number: position + 1 })}
                </span>
                {/* The analyst marks a registration whose biometrics matched another person: it leaves the case's failure. */}
                {position > 0 && (
                  <Checkbox
                    size="small"
                    className="mt-1 text-sm font-normal"
                    label={t('case.falseMatch')}
                    aria-label={t('case.falseMatchOf', { number: position + 1 })}
                    checked={marked?.includes(position) ?? false}
                    onChange={(checked) => markFalseMatch(theCase.id, position, checked)}
                  />
                )}
              </TableHeadCell>
            ))}
          </tr>
        </thead>
        <tbody>
          {FIELDS.map(({ key, value, show, measure }) => (
            <tr key={key}>
              <TableHeadCell scope="row">{t(`case.fields.${key}`)}</TableHeadCell>
              {theCase.registrations.map((registration, position) => {
                const differs = position > 0 && !measure && value(registration) !== value(first)
                return (
                  <TableCell
                    key={registration.id}
                    data-differs={differs || undefined}
                    className={differs ? 'bg-warning/25 font-bold' : undefined}
                  >
                    {key === 'failure' && marked?.includes(position)
                      ? outcomeLabel('falseMatch')
                      : show
                        ? show(registration)
                        : value(registration) || '—'}
                    {differs && <span className="sr-only">{t('case.differs')}</span>}
                  </TableCell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </Table>

      <ReviewForm caseId={theCase.id} />
    </div>
  )
}

/** The case's review: its status in the triage and a note. */
function ReviewForm({ caseId }: { caseId: string }) {
  const { t } = useTranslation('cases')
  const saved = useReviews((state) => state.reviews[caseId])
  const review = useReviews((state) => state.review)
  const [status, setStatus] = useState<ReviewStatus>(saved?.status ?? 'pending')
  const [note, setNote] = useState(saved?.note ?? '')
  // The confirmation after saving, until the form changes again.
  const [justSaved, setJustSaved] = useState(false)
  const changed = status !== (saved?.status ?? 'pending') || note !== (saved?.note ?? '')

  return (
    <section
      data-component="ReviewForm"
      aria-labelledby="review-title"
      data-part="review"
      className="flex flex-col gap-3 rounded-2xl border-2 border-border p-4"
    >
      <h2 id="review-title" className="m-0 flex items-center gap-2 text-lg font-bold">
        {t('review.title')} <ReviewChip status={saved?.status ?? 'pending'} />
      </h2>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          review(caseId, { status, note })
          setJustSaved(true)
        }}
      >
        <Select
          label={t('review.status')}
          value={status}
          onChange={(value) => {
            setStatus(value)
            setJustSaved(false)
          }}
          options={REVIEW_ORDER.map((value) => ({ value, label: reviewLabel(value) }))}
          className="sm:max-w-xs"
        />
        <TextField
          multiline
          rows={3}
          label={t('review.note')}
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setJustSaved(false)
          }}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!changed}>
            {t('review.save')}
          </Button>
          <output className="text-sm text-muted-foreground">{justSaved && t('review.saved')}</output>
        </div>
      </form>
    </section>
  )
}
