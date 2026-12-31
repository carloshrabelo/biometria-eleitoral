import { ArrowBendLeftUpIcon, ArrowBendRightDownIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Totals } from '../domain/types'
import { formatNumber } from '../lib/format'
import { Button, IconButton } from '../puniui/components/ui/button'
import * as Biometrics from '../biometrics/Icon'
import { placeName } from '../i18n/places'
import type { Area } from './drillDown'

type Props = {
  area: Area
  totals: Totals
  /** Without a function, the button is disabled (last level for the drill down, country for the drill up). */
  onDrillDown?: () => void
  onDrillUp?: () => void
  onClose: () => void
}

/**
 * The popup of the clicked area (screen 01): the name, the total of voters and those below the thresholds (face or
 * fingerprint), and those of face and fingerprint, fingerprint and face, and the Drill up (left) and Drill down (right)
 * actions. Opens with focus on it; Esc closes it.
 */
export function AreaPopup({ area, totals, onDrillDown, onDrillUp, onClose }: Props) {
  const { t } = useTranslation('map')
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  const rows = [
    { kind: 'faceAndFingerprint', label: t('measures.faceAndFingerprint'), value: totals.faceAndFingerprint },
    { kind: 'fingerprint', label: t('measures.fingerprint'), value: totals.fingerprint },
    { kind: 'face', label: t('measures.face'), value: totals.face },
  ] as const

  return (
    // Non-modal dialog: the map stays usable while it is open.
    <dialog
      data-component="AreaPopup"
      data-kind={area.kind}
      data-id={area.id}
      open
      ref={ref}
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      className="static m-0 w-[22rem] max-w-[calc(100vw-8rem)] rounded-2xl border-2 border-border bg-card text-card-foreground shadow-xl outline-none"
    >
      <div className="flex items-center gap-2 py-1 pr-1 pl-4">
        <h2 id={titleId} className="m-0 flex-1 text-base text-balance">
          <span className="font-normal text-muted-foreground">{t(`popup.kind.${area.kind}`)}:</span> {placeName(area)}
        </h2>
        <IconButton size="small" label={t('popup.close')} onClick={onClose} icon={<XIcon weight="bold" />} />
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3 px-4 pb-3">
        <dl className="m-0 flex flex-col justify-center gap-3 rounded-xl bg-muted p-3">
          <div>
            <dt className="text-xs text-muted-foreground">{t('popup.totalVoters')}</dt>
            <dd className="m-0 font-display text-xl font-bold tabular-nums">{formatNumber(totals.totalVoters)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t('popup.belowThresholds')}</dt>
            <dd className="m-0 font-display text-xl font-bold tabular-nums">{formatNumber(totals.belowThresholds)}</dd>
          </div>
        </dl>
        <dl className="m-0 flex flex-col gap-2">
          {rows.map(({ kind, label, value }) => (
            // The icon sits inside the <dt> (a <dl> only accepts <dt> and <dd>), placed at the left of the row.
            <div key={kind} className="relative min-h-9 pl-11">
              <dt className="text-xs text-muted-foreground">
                <Biometrics.Icon kind={kind} className="absolute top-1/2 left-0 -translate-y-1/2" />
                {label}
              </dt>
              <dd className="m-0 font-display font-bold text-destructive-ink tabular-nums">{formatNumber(value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex justify-between border-t-2 border-border px-2 py-1">
        <Button variant="ghost" size="small" disabled={!onDrillUp} onClick={onDrillUp} startIcon={<ArrowBendLeftUpIcon weight="bold" />}>
          {t('popup.drillUp')}
        </Button>
        <Button
          variant="ghost"
          size="small"
          disabled={!onDrillDown}
          onClick={onDrillDown}
          endIcon={<ArrowBendRightDownIcon weight="bold" />}
        >
          {t('popup.drillDown')}
        </Button>
      </div>
    </dialog>
  )
}
