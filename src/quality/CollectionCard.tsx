import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { QualityRecord } from '../data/qualityRecords'
import { goodFingers, QUALITY_THRESHOLD, type QualityVerdict, qualityVerdictLabel } from '../domain/biometrics'
import { registrationPhoto } from '../mocks/avatar'
import { cn } from '../puniui/lib/utils'
import { FingerprintImage } from './FingerprintImage'
import { qualityFilter } from './qualityFilter'

// The verdict's colour: green within the parameters, red to re-enroll. Written out for Tailwind.
export const VERDICT_TONE: Record<QualityVerdict, string> = {
  ok: 'bg-success/15 text-success-ink',
  face: 'bg-destructive/10 text-destructive-ink',
  fingerprints: 'bg-destructive/10 text-destructive-ink',
  both: 'bg-destructive/15 text-destructive-ink',
}

/** One collection: the illustrated face and the ten drawn fingerprints, each as good as its score, with the scores. */
export function CollectionCard({ record }: { record: QualityRecord }) {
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
      <FingerprintGrid record={record} />
    </article>
  )
}

/** The ten drawn fingerprints of a collection, each as good as its score, with the score and the NFIQ. */
export function FingerprintGrid({ record, className }: { record: QualityRecord; className?: string }) {
  const { t } = useTranslation('reports')
  const { quality } = record
  return (
    <ul
      data-component="FingerprintGrid"
      aria-label={t('quality.card.fingerprintsOf', { name: record.name })}
      className={cn('m-0 grid list-none grid-cols-5 gap-x-1 gap-y-2 p-0', className)}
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
  )
}
