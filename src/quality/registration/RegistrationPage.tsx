import { ArrowLeftIcon } from '@phosphor-icons/react'
import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router'
import { useCase } from '../../api/hooks'
import type { QualityRecord } from '../../data/qualityRecords'
import { GOOD_FINGERS_NEEDED, goodFingers, matchedFingers, QUALITY_THRESHOLD, similarityScore } from '../../domain/biometrics'
import { VoterStatusChip } from '../../layout/VoterStatusChip'
import { formatNumber, formatVoterId } from '../../lib/format'
import { registrationPhoto } from '../../mocks/avatar'
import { Empty } from '../../puniui/components/ui/empty'
import { Table, TableCell, TableHeadCell } from '../../puniui/components/ui/table'
import { cn } from '../../puniui/lib/utils'
import { summarize } from '../aggregate'
import { FingerprintGrid } from '../CollectionCard'
import { useQuality } from '../context'
import { decimal, percent } from '../format'
import { qualityFilter } from '../qualityFilter'
import { formatDate, RegistrationItem, VerdictChip } from './shared'

/** One registration in detail: its data, its collection quality in full, how it compares with its zone and state, and its case. */
export function RegistrationPage() {
  const { t } = useTranslation('registration')
  const { registrationId } = useParams()
  const [params] = useSearchParams()
  const { data } = useQuality()
  const record = data?.find(({ id }) => id === registrationId)
  const query = params.get('q')
  const back = query ? { pathname: '/qualidade/inscricao', search: `?${new URLSearchParams({ q: query })}` } : '/qualidade/inscricao'

  return (
    <div data-component="RegistrationPage" className="flex flex-col gap-6">
      <Link to={back} className="inline-flex items-center gap-1 self-start text-sm font-bold text-primary-ink underline">
        <ArrowLeftIcon weight="bold" aria-hidden="true" /> {t(query ? 'detail.backToResults' : 'detail.back')}
      </Link>
      {record ? (
        <RegistrationDetails record={record} records={data ?? []} search={query ? `?${new URLSearchParams({ q: query })}` : undefined} />
      ) : (
        <section aria-labelledby="registration-not-found" data-part="not-found">
          <h2 id="registration-not-found" className="m-0 text-lg font-bold">
            {t('detail.notFound')}
          </h2>
          <Empty description={t('detail.notFoundHint')} />
        </section>
      )}
    </div>
  )
}

function RegistrationDetails({ record, records, search }: { record: QualityRecord; records: QualityRecord[]; search?: string }) {
  const { t } = useTranslation(['registration', 'common'])
  const photo = useMemo(
    () => registrationPhoto(record.caseId, record.id, record.position, record.sex, record.firstSex, record.sameName),
    [record],
  )
  const fields: [string, ReactNode][] = [
    [
      t('detail.fields.voterId'),
      <span key="voterId" className="tabular-nums">
        {formatVoterId(record.voterId)}
      </span>,
    ],
    [
      t('detail.fields.birthDate'),
      <span key="birthDate" className="tabular-nums">
        {formatDate(record.birthDate)}
      </span>,
    ],
    [t('detail.fields.sex'), record.sex ? t(`detail.sex.${record.sex}`) : t('detail.notInformed')],
    [t('detail.fields.status'), <VoterStatusChip key="status" status={record.status} />],
    [
      t('detail.fields.place'),
      `${t('common:zoneOfMunicipality', { number: record.zoneNumber, municipality: record.municipality })}/${record.stateAbbr}`,
    ],
    [
      t('detail.fields.collectedAt'),
      <span key="collectedAt" className="tabular-nums">
        {formatDate(record.collectedAt)}
      </span>,
    ],
  ]

  return (
    <article
      data-component="RegistrationDetails"
      aria-labelledby="registration-name"
      data-id={record.id}
      data-verdict={record.verdict}
      className="flex flex-col gap-8"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <img
          src={photo}
          alt={t('detail.photo', { name: record.name })}
          className="h-40 w-30 flex-none rounded-2xl border border-border object-cover"
          style={{ filter: qualityFilter(record.quality.face) }}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="registration-name" className="m-0 text-2xl font-bold">
              {record.name}
            </h2>
            <VerdictChip verdict={record.verdict} />
          </div>
          <dl aria-label={t('detail.data')} className="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map(([label, value]) => (
              <div key={label} className="flex flex-col">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="m-0 text-sm font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>
      <QualitySection record={record} />
      <ComparisonSection record={record} records={records} />
      <CaseSection record={record} records={records} search={search} />
    </article>
  )
}

/** The collection quality in full: the face and the good fingerprints against their thresholds, the ten fingers, the verdict. */
function QualitySection({ record }: { record: QualityRecord }) {
  const { t } = useTranslation('registration')
  const { quality } = record
  const good = goodFingers(quality)
  const faceOk = quality.face >= QUALITY_THRESHOLD.face
  const fingersOk = good >= GOOD_FINGERS_NEEDED
  const measures = [
    {
      key: 'face',
      label: t('detail.quality.face'),
      value: t('detail.quality.faceScore', { score: formatNumber(quality.face) }),
      limit: t('detail.quality.faceThreshold', { threshold: QUALITY_THRESHOLD.face }),
      ok: faceOk,
    },
    {
      key: 'fingerprints',
      label: t('detail.quality.fingerprints'),
      value: t('detail.quality.goodFingers', { good, threshold: QUALITY_THRESHOLD.finger }),
      limit: t('detail.quality.goodNeeded', { needed: GOOD_FINGERS_NEEDED }),
      ok: fingersOk,
    },
  ]
  return (
    <section data-component="QualitySection" aria-labelledby="registration-quality" data-part="quality" className="flex flex-col gap-3">
      <h3 id="registration-quality" className="m-0 text-lg font-bold">
        {t('detail.quality.title')}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {measures.map(({ key, label, value, limit, ok }) => (
          <div key={key} data-part={key} data-ok={ok} className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className={cn('text-xl font-bold tabular-nums', ok ? 'text-success-ink' : 'text-destructive-ink')}>{value}</span>
            <span className="text-xs text-muted-foreground">
              {limit} · {ok ? t('detail.quality.within') : t('detail.quality.below')}
            </span>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <FingerprintGrid record={record} className="mx-auto max-w-md" />
      </div>
      <div data-part="verdict" className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
        <span className="text-sm text-muted-foreground">{t('detail.quality.verdict')}</span>
        <VerdictChip verdict={record.verdict} className="self-start text-sm" />
        <p className="m-0 text-sm">{t(`detail.quality.meaning.${record.verdict}`)}</p>
      </div>
    </section>
  )
}

/** This collection next to the averages of its zone, its state and the country (from the records). */
function ComparisonSection({ record, records }: { record: QualityRecord; records: QualityRecord[] }) {
  const { t } = useTranslation(['registration', 'common'])
  const rows = useMemo(
    () => [
      { key: 'self', label: t('detail.comparison.self'), area: summarize(record.id, [record]) },
      {
        key: 'zone',
        label: t('detail.comparison.zone', {
          zone: t('common:zoneOfMunicipality', { number: record.zoneNumber, municipality: record.municipality }),
        }),
        area: summarize(
          record.zoneId,
          records.filter(({ zoneId }) => zoneId === record.zoneId),
        ),
      },
      {
        key: 'state',
        label: t('detail.comparison.state', { state: record.stateAbbr }),
        area: summarize(
          record.stateId,
          records.filter(({ stateId }) => stateId === record.stateId),
        ),
      },
      { key: 'country', label: t('detail.comparison.country'), area: summarize('BR', records) },
    ],
    [record, records, t],
  )
  return (
    <section
      data-component="ComparisonSection"
      aria-labelledby="registration-comparison"
      data-part="comparison"
      className="flex flex-col gap-3"
    >
      <div>
        <h3 id="registration-comparison" className="m-0 text-lg font-bold">
          {t('detail.comparison.title')}
        </h3>
        <p className="m-0 text-sm text-muted-foreground">{t('detail.comparison.description')}</p>
      </div>
      <Table caption={t('detail.comparison.caption')} size="small" containerClassName="max-w-full">
        <thead>
          <tr>
            <TableHeadCell scope="col">{t('detail.comparison.area')}</TableHeadCell>
            <TableHeadCell scope="col" align="right">
              {t('detail.comparison.registrations')}
            </TableHeadCell>
            <TableHeadCell scope="col" align="right">
              {t('detail.comparison.face')}
            </TableHeadCell>
            <TableHeadCell scope="col" align="right">
              {t('detail.comparison.goodFingers')}
            </TableHeadCell>
            <TableHeadCell scope="col" align="right">
              {t('detail.comparison.nfiq')}
            </TableHeadCell>
            <TableHeadCell scope="col" align="right">
              {t('detail.comparison.within')}
            </TableHeadCell>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, area }) => (
            <tr key={key} data-row={key} className={key === 'self' ? 'font-bold' : undefined}>
              <TableHeadCell scope="row" className="font-[inherit]">
                {label}
              </TableHeadCell>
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
              <TableCell align="right" className="tabular-nums">
                {key === 'self'
                  ? area.withinPercent === 100
                    ? t('detail.comparison.yes')
                    : t('detail.comparison.no')
                  : percent(area.withinPercent)}
              </TableCell>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

/** The registration's case: a link to it, the similarity to its first registration, and its other registrations. */
function CaseSection({ record, records, search }: { record: QualityRecord; records: QualityRecord[]; search?: string }) {
  const { t } = useTranslation('registration')
  const others = useMemo(
    () => records.filter(({ caseId, id }) => caseId === record.caseId && id !== record.id).sort((a, b) => a.position - b.position),
    [record, records],
  )
  const count = others.length + 1
  // The similarity is in the case (only from the second registration on).
  const { data: theCase, loading } = useCase(record.position > 0 ? record.caseId : undefined)
  const similarity = theCase?.case.registrations.find(({ id }) => id === record.id)?.similarity
  return (
    <section data-component="CaseSection" aria-labelledby="registration-case" data-part="case" className="flex flex-col gap-3">
      <div>
        <h3 id="registration-case" className="m-0 text-lg font-bold">
          {t('detail.case.title')} <span className="font-mono">{record.caseId}</span>
        </h3>
        <p className="m-0 text-sm text-muted-foreground">
          {t('detail.case.description', { count, kind: t(count > 2 ? 'detail.case.kind.plurality' : 'detail.case.kind.duplicate') })}
        </p>
      </div>
      <Link to={`/casos/${record.caseId}`} className="self-start text-sm font-bold text-primary-ink underline">
        {t('detail.case.open', { caseId: record.caseId })}
      </Link>
      {record.position === 0 ? (
        <p className="m-0 text-sm">{t('detail.case.reference')}</p>
      ) : (
        <div data-part="similarity" className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4" aria-busy={loading}>
          <span className="text-sm text-muted-foreground">{t('detail.case.similarity')}</span>
          {similarity ? (
            <>
              <span className="text-xl font-bold tabular-nums">
                {t('detail.case.similarityValue', { score: formatNumber(similarityScore(similarity)) })}
              </span>
              <span className="text-xs text-muted-foreground">
                {t('detail.case.matched', { matched: matchedFingers(similarity) })} ·{' '}
                {t('detail.case.faceSimilarity', { score: formatNumber(similarity.face) })}
              </span>
            </>
          ) : (
            loading && <span className="text-sm">{t('detail.case.loadingSimilarity')}</span>
          )}
        </div>
      )}
      {others.length > 0 && (
        <>
          <h4 className="m-0 text-base font-bold">{t('detail.case.others')}</h4>
          <ul className="m-0 list-none rounded-2xl border border-border bg-card px-3 py-0">
            {others.map((other) => (
              <RegistrationItem
                key={other.id}
                record={other}
                search={search}
                note={other.position === 0 ? t('detail.case.first') : undefined}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
