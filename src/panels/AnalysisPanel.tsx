import {
  CaretLeftIcon,
  CaretRightIcon,
  FingerprintIcon,
  FunnelXIcon,
  MapPinAreaIcon,
  SealCheckIcon,
  type Icon,
  PushPinIcon,
  PushPinSlashIcon,
  SignatureIcon,
  UserIcon,
} from '@phosphor-icons/react'
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { FingerName, AnalysisRegistration, Hand } from '../domain/types'
import { maskVoterId } from '../lib/format'
import { STATES } from '../map/drillDown'
import { useOffices, useZoneCases } from '../api/hooks'
import { Avatar } from '../puniui/components/ui/avatar'
import { IconButton } from '../puniui/components/ui/button'
import { Button } from '../puniui/components/ui/button'
import { Descriptions } from '../puniui/components/ui/descriptions'
import { Empty } from '../puniui/components/ui/empty'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { Tag } from '../puniui/components/ui/tag'
import { type FailureKind, failureLabel, outcomeLabel, reviewedCase } from '../domain/cases'
import { useReviews } from '../store/useReviews'
import { FailureChip, PriorityLabel } from '../layout/FailureChip'
import { VoterStatusChip } from '../layout/VoterStatusChip'
import { useApp } from '../store/useApp'
import { activeFilterCount, initialFilters } from '../domain/filters'
import { panelData } from '../mocks/panelData'
import { cn } from '../puniui/lib/utils'
import { SignatureFigure } from './SignatureFigure'
import { qualityFilter } from '../quality/qualityFilter'
import { BiometricsFigure } from './BiometricsFigure'
import { MATCH_THRESHOLD, matchedFingers, type Similarity, similarityScore } from '../domain/biometrics'
import { placeName } from '../i18n/places'

/**
 * A registration's failure compared with the first: a red side border and light red background for a sign of fraud, the
 * same in amber for a re-enrollment; a system copy is not marked.
 */
const FAILURE_HIGHLIGHT: Partial<Record<FailureKind, string>> = {
  fraud: 'rounded-r-xl border-l-4 border-destructive bg-destructive/10 px-3 py-2',
  reenrollment: 'rounded-r-xl border-l-4 border-warning bg-warning/15 px-3 py-2',
}

/**
 * Análise: the electoral zone (a search among the state's offices; clicking an office on the map picks it) and the
 * zone's duplicates, one case at a time, with the registrations of the same person. In a state's drill-down the state
 * is that one and the state picker goes away; outside it, the state is picked here. The pickers and the case controls
 * stick to the top on scroll, and the first person can be pinned with them, to compare with the others.
 */
export function AnalysisPanel() {
  const { t } = useTranslation('analysis')
  const office = useApp((state) => state.office)
  const chooseOffice = useApp((state) => state.chooseOffice)
  const openFilters = useApp((state) => state.openFilters)
  const applyFilters = useApp((state) => state.applyFilters)
  const level = useApp((state) => state.level)
  const [chosenState, setChosenState] = useState<string>()
  // The state (IBGE code): the drill-down's; outside it, the chosen zone's or the one chosen here.
  const stateId = level.kind === 'state' ? level.state.id : (office?.stateId ?? chosenState)
  const officeState = STATES.find(({ id }) => id === stateId)
  // The state's zones that pass the filters (the offices request already comes filtered).
  const { data: offices, loading: loadingZones } = useOffices()
  const zones = useMemo(
    () => (offices ?? []).filter(({ office }) => office.stateId === stateId).map(({ office }) => office),
    [offices, stateId],
  )
  // A zone from another state (kept from before) does not count here.
  const zone = office?.stateId === stateId ? office : undefined
  const outsideFilters = zone !== undefined && offices !== undefined && !zones.some(({ id }) => id === zone.id)
  // With any filter active, every empty state (zone filtered out, zone without occurrences, state with no zone passing)
  // is the filters notice.
  const filtered = useApp((state) => activeFilterCount(state.filters, initialFilters(panelData.filters)) > 0)
  const statesWithoutZones = officeState !== undefined && offices !== undefined && zones.length === 0
  // The zone's occurrence groups (duplicates and pluralities), fetched again on every zone or filter change.
  const { data: casesOfZone, loading: loadingCases } = useZoneCases(zone?.id)
  const cases = loadingCases ? [] : (casesOfZone ?? [])
  // The open case belongs to the zone: a new zone starts over from the first.
  const [page, setPage] = useState<{ zone?: string; index: number }>({ index: 0 })
  // A link to a case opens that one, until the user pages or changes zone.
  const requestedCase = useApp((state) => state.requestedCase)
  const caseOpened = useApp((state) => state.caseOpened)
  const requested = requestedCase ? cases.findIndex(({ id }) => id === requestedCase) : -1
  const index = requested >= 0 ? requested : page.zone === zone?.id ? page.index : 0
  // Changing case slides like a slider, in the paging direction: going forward moves the case out to the left and
  // brings the new one in from the right; going back, the opposite (View Transitions; without them or with reduced
  // motion, it swaps directly).
  const goTo = (target: number) => {
    const swap = () => {
      caseOpened()
      setPage({ zone: zone?.id, index: target })
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return swap()
    document.documentElement.dataset.pager = target > index ? 'next' : 'prev'
    document.startViewTransition(() => flushSync(swap))
  }
  const currentCase = cases[index]
  // The case after the triage: without the registrations marked as false matches on the case page.
  const falseMatches = useReviews((state) => (currentCase ? state.falseMatches[currentCase.id] : undefined))
  const reviewed = currentCase
    ? reviewedCase(
        currentCase.registrations.map(({ name, voterId, status, zoneId }) => ({ name, voterId, status, zoneId })),
        falseMatches,
      )
    : undefined
  const [pinned, setPinned] = useState(false)
  // The registrations' tab (biometrics or signature): one for all, switching it in one switches it in all.
  const [comparison, setComparison] = useState<Comparison>('similarity')
  const tabs = { comparison, onComparisonChange: setComparison }
  const [first, ...rest] = currentCase?.registrations ?? []
  // The case's zones, numbered in the order they first appear; a zone seen before keeps its number. They become the map
  // pins (the layer with the person's zones, the first one pulsing) and the tag on each registration.
  const zoneOrder = useMemo(() => {
    const order = new Map<string, number>()
    for (const voter of currentCase?.registrations ?? []) if (!order.has(voter.zoneId)) order.set(voter.zoneId, order.size + 1)
    return order
  }, [currentCase])
  const highlightZones = useApp((state) => state.highlightZones)
  useEffect(() => {
    const coordinates = new Map(
      (currentCase?.registrations ?? []).flatMap((voter) => (voter.coordinate ? [[voter.zoneId, voter.coordinate] as const] : [])),
    )
    highlightZones(
      [...zoneOrder].flatMap(([id, order]) => {
        const coordinate = coordinates.get(id)
        return coordinate ? [{ id, order, coordinate }] : []
      }),
    )
    return () => highlightZones([])
  }, [currentCase, zoneOrder, highlightZones])

  return (
    <div data-component="AnalysisPanel" data-zone={zone?.id} aria-busy={loadingZones || loadingCases} className="flex flex-col gap-3">
      {/* The zone and the cases stick to the top; with the first person pinned, that registration sticks instead (its
          own sticky, in the list) and they scroll along. */}
      <div
        data-part="sticky-header"
        data-sticky={!(first && pinned)}
        className="z-10 -my-3 flex flex-col gap-3 border-b border-border bg-card py-3 data-[sticky=true]:sticky data-[sticky=true]:-top-4"
      >
        {/* State and zone on the same line: the state with just its abbreviation, narrow (3ch and the arrow). */}
        <div data-part="zone-picker" className="flex items-end gap-2">
          {level.kind !== 'state' && (
            <Select
              size="small"
              label={t('picker.state')}
              placeholder={t('picker.state')}
              className="w-[calc(3ch+3rem)] shrink-0"
              options={STATES.map(({ id, abbr }) => ({ value: id, label: abbr }))}
              value={stateId ?? ''}
              onChange={(value) => {
                setChosenState(value)
                chooseOffice(undefined)
              }}
            />
          )}
          <Select
            size="small"
            className="min-w-0 flex-1"
            label={t('picker.zone')}
            placeholder={!officeState ? t('picker.chooseState') : loadingZones ? t('picker.loadingZones') : t('picker.searchZone')}
            searchable
            searchLabel={t('picker.searchLabel')}
            noOptionsText={t('picker.noZones')}
            disabled={loadingZones || zones.length === 0}
            options={zones.map((zone) => ({ value: zone.id, label: placeName(zone) }))}
            value={zone?.id ?? ''}
            onChange={(id) => chooseOffice(zones.find((candidate) => candidate.id === id))}
          />
        </div>
        {currentCase && (
          <div data-part="pager" data-id={currentCase.id} className="flex items-center justify-between gap-2">
            <IconButton
              label={t('pager.previous')}
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              icon={<CaretLeftIcon weight="bold" />}
            />
            <div className="text-center" aria-live="polite">
              <h3 id="duplicates" className="m-0 text-base">
                {currentCase.registrations.length > 2 ? t('pager.plurality') : t('pager.duplicate')}{' '}
                {/* Only the number animates: it goes up going forward and down going back (View Transitions). */}
                <span className="pager-count inline-block tabular-nums">{index + 1}</span> {t('pager.of', { total: cases.length })}
              </h3>
              <p className="m-0 text-sm text-muted-foreground">
                {t('pager.registrations', { count: currentCase.registrations.length })} ·{' '}
                <span className="font-mono">{currentCase.id}</span>
              </p>
              {/* The case's failure and priority: the cases come most urgent first. */}
              <p data-part="case-failure" className="m-0 mt-1 flex items-center justify-center gap-2 text-xs">
                {reviewed && <FailureChip failure={reviewed.failure} />}
                {reviewed && reviewed.failure !== 'falseMatch' && <PriorityLabel priority={reviewed.priority} />}
              </p>
            </div>
            <IconButton
              label={t('pager.next')}
              disabled={index === cases.length - 1}
              onClick={() => goTo(index + 1)}
              icon={<CaretRightIcon weight="bold" />}
            />
          </div>
        )}
      </div>
      {currentCase ? (
        // The registrations separated by a light line, without cards. The first one, when pinned, stays on top.
        <ol
          data-part="registrations"
          aria-labelledby="duplicates"
          className="pager-list m-0 flex list-none flex-col divide-y divide-border p-0"
        >
          {first && (
            // Pinned, it sticks to the top of the panel over what scrolls (the -mt/pt covers the space above without
            // moving anything).
            <li
              data-part="first-registration"
              data-sticky={pinned}
              className="pb-3 data-[sticky=true]:sticky data-[sticky=true]:-top-4 data-[sticky=true]:z-10 data-[sticky=true]:-mt-3 data-[sticky=true]:bg-card data-[sticky=true]:pt-3 data-[sticky=true]:shadow-[0_1px_0_var(--border)]"
            >
              <RegistrationCard
                registration={first}
                position={0}
                zoneOrder={zoneOrder.get(first.zoneId)}
                pinned={pinned}
                onPin={setPinned}
                {...tabs}
              />
            </li>
          )}
          {rest.map((registration, listIndex) => (
            <li key={registration.id} className="py-3 first:pt-0 last:pb-0">
              <RegistrationCard
                registration={registration}
                position={listIndex + 1}
                zoneOrder={zoneOrder.get(registration.zoneId)}
                falseMatch={falseMatches?.includes(listIndex + 1)}
                {...tabs}
              />
            </li>
          ))}
        </ol>
      ) : zone && loadingCases ? (
        <AnalysisSkeleton />
      ) : filtered && (zone || statesWithoutZones) ? (
        // With a filter, the empty state is the filters': it says what was left out and what to do.
        <EmptyState
          part="out-of-filters"
          icon={<FunnelXIcon size={26} weight="bold" aria-hidden="true" />}
          title={zone && !outsideFilters ? t('empty.noneWithFilters') : t('empty.zoneOutsideFilters')}
          text={
            !zone
              ? t('empty.noZonePasses', { state: officeState?.name ?? t('empty.thisState') })
              : outsideFilters
                ? t('empty.zoneFiltered', { zone: placeName(zone) })
                : t('empty.zoneWithoutMatches', { zone: placeName(zone) })
          }
        >
          <Button size="small" variant="secondary" onClick={() => openFilters(true)}>
            {t('empty.adjustFilters')}
          </Button>
          <Button size="small" variant="ghost" onClick={() => applyFilters(initialFilters(panelData.filters))}>
            {t('empty.clearFilters')}
          </Button>
        </EmptyState>
      ) : zone ? (
        <EmptyState
          part="no-occurrences"
          icon={<SealCheckIcon size={26} weight="bold" aria-hidden="true" />}
          title={t('empty.noOccurrences')}
          text={t('empty.noOccurrencesText', { zone: placeName(zone) })}
          tone="success"
        />
      ) : (
        <EmptyState
          part="no-zone"
          icon={<MapPinAreaIcon size={26} weight="bold" aria-hidden="true" />}
          title={t('empty.chooseZone')}
          text={officeState ? t('empty.chooseZoneText') : t('empty.chooseStateAndZoneText')}
        />
      )}
    </div>
  )
}

/** A state without cases (no zone, no occurrence, zone outside the filters): icon, title, text and actions. */
function EmptyState({
  part,
  icon,
  title,
  text,
  tone = 'muted',
  children,
}: {
  part: string
  icon: ReactNode
  title: string
  text: string
  tone?: 'muted' | 'success'
  children?: ReactNode
}) {
  return (
    // mt-4: the header above has -mb-3 (the sticky), which eats the gap; the margin keeps the frame away from it.
    <div data-component="EmptyState" data-part={part} className="mt-4 rounded-2xl border-2 border-dashed border-border">
      <Empty
        size="small"
        image={
          <span
            className={cn(
              'flex size-12 items-center justify-center rounded-full',
              tone === 'success' ? 'bg-success/15 text-success-ink' : 'bg-muted text-muted-foreground',
            )}
          >
            {icon}
          </span>
        }
        description={
          <>
            <strong className="block text-base text-foreground">{title}</strong>
            {text}
          </>
        }
      >
        {children}
      </Empty>
    </div>
  )
}

/** A skeleton block with the exact size of what it replaces (the class gives the height, the width and the corner). */
const Bone = ({ className }: { className: string }) => <Skeleton data-component="Bone" variant="rectangular" className={className} />

/**
 * A "Label: value" line of the small Descriptions: the box has the line's height (20 px) and the blocks, the text's.
 */
function BoneRow({ label, value }: { label: string; value: string }) {
  return (
    <div data-component="BoneRow" className="flex h-5 items-center gap-2">
      <Bone className={`h-3.5 rounded-md ${label}`} />
      <Bone className={`h-3.5 rounded-md ${value}`} />
    </div>
  )
}

/**
 * The case's skeleton while the zone's occurrences arrive, with the sizes measured on the real components: the case
 * controls (44 px buttons, a 24 px title and a two-line subtitle) and two registrations (name, 3×4 photo, Descriptions
 * of 20, 20 and 24 px, a 24 px title, 22 px tabs and, in the second one, the 366 × 120 figure).
 */
function AnalysisSkeleton() {
  const { t } = useTranslation('analysis')
  return (
    <div data-component="AnalysisSkeleton" data-part="loading" className="flex flex-col gap-3">
      <output className="sr-only">{t('loading')}</output>
      <div aria-hidden="true" className="flex items-center justify-between gap-2">
        <Bone className="size-11 rounded-2xl" />
        <div className="flex flex-col items-center">
          <div className="flex h-6 items-center">
            <Bone className="h-4.5 w-36 rounded-md" />
          </div>
          <div className="flex h-5 items-center">
            <Bone className="h-3.5 w-48 rounded-md" />
          </div>
          <div className="flex h-5 items-center">
            <Bone className="h-3.5 w-28 rounded-md" />
          </div>
          {/* The case's failure and priority. */}
          <div className="mt-1 flex h-6 items-center gap-2">
            <Bone className="h-6 w-32 rounded-xl" />
            <Bone className="h-3 w-20 rounded-md" />
          </div>
        </div>
        <Bone className="size-11 rounded-2xl" />
      </div>
      <div aria-hidden="true" className="flex flex-col divide-y divide-border">
        {[0, 1].map((position) => (
          <div key={position} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
            {/* The name (a 25 px line); in the first one, beside the pin button (36 px). */}
            <div className="flex items-center gap-2">
              <Bone className="h-6 w-6 shrink-0 rounded-lg" />
              <div className="flex h-[1.55rem] flex-1 items-center">
                <Bone className="h-5 w-3/5 rounded-md" />
              </div>
              {position === 0 && <Bone className="size-9 rounded-2xl" />}
            </div>
            <div className="flex items-start gap-3">
              <Bone className="h-28 w-21 rounded-xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <BoneRow label="w-16" value="w-28" />
                  <BoneRow label="w-10" value="w-14" />
                  <div className="flex h-6 items-center gap-2">
                    <Bone className="h-3.5 w-12 rounded-md" />
                    <Bone className="h-6 w-16 rounded-full" />
                  </div>
                </div>
                <div className="flex h-6 items-center gap-2">
                  <Bone className="h-3.5 w-20 rounded-md" />
                  <Bone className="h-4.5 w-32 rounded-md" />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex h-5.5 items-start gap-4 border-b border-border">
                <Bone className="h-4 w-22 rounded-md" />
                <Bone className="h-4 w-24 rounded-md" />
              </div>
              {position === 0 ? (
                <div className="flex flex-col">
                  <div className="flex h-5 items-center">
                    <Bone className="h-3.5 w-full rounded-md" />
                  </div>
                  <div className="flex h-5 items-center">
                    <Bone className="h-3.5 w-2/5 rounded-md" />
                  </div>
                </div>
              ) : (
                <Bone className="aspect-[366/120] w-full rounded-xl" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** The zone tag before the name: just the counter, the zone's number in the case (the map pin's; a repeated zone repeats it). */
function ZoneTag({ order }: { order?: number }) {
  const { t } = useTranslation('analysis')
  if (order === undefined) return null
  return (
    <span data-component="ZoneTag" data-part="zone-tag" className="shrink-0">
      {/* Secondary amber, like the layer's pins. */}
      <Tag
        layout="stacked"
        className="border-[color:var(--secondary-shadow,var(--secondary))] bg-secondary text-secondary-foreground"
        value={
          <>
            <span className="sr-only">{t('zoneTag')}</span>
            {order}
          </>
        }
      />
    </span>
  )
}

/**
 * A registration of the case: the name across the whole line, the photo and the data and, in tabs, the biometrics (from
 * the second one on, the comparison with the first) and the signature.
 */
function RegistrationCard({
  registration,
  position,
  zoneOrder,
  falseMatch = false,
  pinned,
  onPin,
  comparison,
  onComparisonChange: onComparison,
}: {
  registration: AnalysisRegistration
  position: number
  /** The zone's number in the case (the map pin's). */
  zoneOrder?: number
  /** Marked by the analyst as a false match (on the case page): not highlighted, and says so. */
  falseMatch?: boolean
  /** Only the first one: stuck to the top, with the pickers, or in the list. */
  pinned?: boolean
  onPin?: (pinned: boolean) => void
  comparison: Comparison
  onComparisonChange: (comparison: Comparison) => void
}) {
  const { t } = useTranslation(['analysis', 'common'])
  const titleId = `registration-${registration.id}`
  const failure = falseMatch ? undefined : registration.failure
  return (
    <article
      data-component="RegistrationCard"
      data-id={registration.id}
      data-position={position}
      data-pinned={pinned}
      aria-labelledby={titleId}
      data-failure={falseMatch ? 'falseMatch' : registration.failure}
      className={cn('flex flex-col gap-2', failure && FAILURE_HIGHLIGHT[failure])}
    >
      <div className="flex items-start gap-2">
        {/* The zone tag (the map pin's number) before the name. */}
        <ZoneTag order={zoneOrder} />
        <h4 id={titleId} className="m-0 flex-1 text-lg leading-snug">
          {registration.name}
          {/* The failure shows as the card's colour; screen readers get it as text. */}
          {failure && FAILURE_HIGHLIGHT[failure] && <span className="sr-only"> ({failureLabel(failure)})</span>}
          {falseMatch && <span className="block text-sm font-normal text-muted-foreground">{outcomeLabel('falseMatch')}</span>}
        </h4>
        {onPin && (
          <IconButton
            size="small"
            label={t('registration.pin')}
            aria-pressed={pinned}
            onClick={() => onPin(!pinned)}
            icon={pinned ? <PushPinSlashIcon weight="bold" /> : <PushPinIcon weight="bold" />}
          />
        )}
      </div>
      <div className="flex items-start gap-3">
        {/* The photo area, in 3×4 format; without a photo, the silhouette. As good as the face's collection score (the
          same filter as the Coletas' pictures); the Avatar takes no style, so it goes on a box around it. */}
        <span
          data-part="photo"
          data-score={registration.quality.face}
          className="flex-none"
          style={{ filter: qualityFilter(registration.quality.face) }}
        >
          <Avatar name={registration.name} src={registration.photo} variant="rounded" className="h-28 w-21">
            <UserIcon weight="fill" aria-hidden="true" className="size-16" />
          </Avatar>
        </span>
        {/* Municipality, zone and status; the voter ID, apart, below. */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Descriptions
            column={1}
            size="small"
            items={[
              { label: t('registration.municipality'), children: `${registration.municipality} – ${registration.stateAbbr}` },
              {
                label: t('registration.zone'),
                children: registration.zoneNumber === undefined ? '' : t('common:zone', { number: registration.zoneNumber }),
              },
              {
                label: t('registration.status'),
                children: <VoterStatusChip status={registration.status} />,
              },
            ]}
          />
          <Descriptions
            column={1}
            size="small"
            items={[
              {
                label: t('registration.voterId'),
                // The last 4 digits are hidden.
                children: (
                  <span className="text-base font-bold tabular-nums">
                    {maskVoterId(registration.voterId)}
                    <span className="sr-only">{t('registration.hiddenDigits')}</span>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </div>
      <RegistrationTabs registration={registration} reference={position === 0} comparison={comparison} onComparisonChange={onComparison} />
    </article>
  )
}

/** The 0–100 values of the face and the ten fingers, as a table for screen readers (the figure is visual only). */
function ValuesTable({
  caption,
  face,
  fingers,
  describe,
}: {
  caption: string
  face: number
  fingers: { hand: Hand; finger: FingerName; score: number }[]
  describe: (value: number, kind: 'face' | 'finger') => string
}) {
  const { t } = useTranslation('analysis')
  return (
    // The box is the one hidden: a table ignores sr-only's 1px height, and its full height lengthened the panel's scroll.
    <div data-component="ValuesTable" className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t('values.collection')}</th>
            <th scope="col">{t('values.value')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{t('values.face')}</th>
            <td>
              {face}, {describe(face, 'face')}
            </td>
          </tr>
          {fingers.map(({ hand, finger, score }) => (
            <tr key={`${hand}-${finger}`}>
              <th scope="row">{t('values.finger', { finger: t(`fingers.${finger}`), hand: t(`hands.${hand}`) })}</th>
              <td>
                {score}, {describe(score, 'finger')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * How much the registration looks like the reference (the first one of the case), finger by finger and the face: the
 * fingers over the match threshold "matched". Simulated: the data has no match scores.
 */
function SimilarityView({ similarity }: { similarity: Similarity }) {
  const { t } = useTranslation('analysis')
  return (
    <div data-component="SimilarityView" className="flex flex-col gap-2">
      <BiometricsFigure face={similarity.face} fingers={similarity.fingers} limits={{ face: MATCH_THRESHOLD, finger: MATCH_THRESHOLD }} />
      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-bold">
          {t('similarity.matched', { matched: matchedFingers(similarity), score: similarityScore(similarity) })}
        </span>
        <span className="text-muted-foreground">{t('similarity.face', { face: similarity.face })}</span>
      </p>
      <ValuesTable
        caption={t('similarity.caption')}
        face={similarity.face}
        fingers={similarity.fingers}
        describe={(value) => (value >= MATCH_THRESHOLD ? t('similarity.match') : t('similarity.noMatch'))}
      />
    </div>
  )
}

// Only the similarity to the reference here: the collection quality is the Qualidade module's.
type Comparison = 'similarity' | 'signature'
const COMPARISONS: { id: Comparison; icon: Icon }[] = [
  { id: 'similarity', icon: FingerprintIcon },
  { id: 'signature', icon: SignatureIcon },
]

/**
 * The registration's biometrics and signature in tabs. The tab is the same in every registration of the Análise
 * (switching it in one switches it in all). The first registration is the reference: the others compare their
 * biometrics with it, so it has no score.
 */
function RegistrationTabs({
  registration,
  reference,
  comparison,
  onComparisonChange: onComparison,
}: {
  registration: AnalysisRegistration
  /** The case's first registration, the basis of the comparison. */
  reference: boolean
  comparison: Comparison
  onComparisonChange: (comparison: Comparison) => void
}) {
  const { t } = useTranslation('analysis')
  const id = (tab: Comparison) => `${tab}-${registration.id}`
  // The arrow keys switch tabs (in every registration) and move the focus along, like the panel's tabs.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    const index = { Home: 0, End: COMPARISONS.length - 1 }[event.key]
    if (step === undefined && index === undefined) return
    event.preventDefault()
    const current = COMPARISONS.findIndex((tab) => tab.id === comparison)
    const next = COMPARISONS[index ?? (current + step! + COMPARISONS.length) % COMPARISONS.length].id
    onComparison(next)
    document.getElementById(`comparison-tab-${id(next)}`)?.focus()
  }
  const caseId = registration.id.slice(0, registration.id.lastIndexOf('-'))

  return (
    <div data-component="RegistrationTabs" data-part="comparison" className="flex flex-col gap-2">
      <div role="tablist" aria-label={t('comparison.label', { name: registration.name })} className="flex gap-4 border-b border-border">
        {COMPARISONS.map((tab) => (
          <button
            key={tab.id}
            id={`comparison-tab-${id(tab.id)}`}
            type="button"
            role="tab"
            aria-selected={tab.id === comparison}
            aria-controls={`comparison-panel-${id(tab.id)}`}
            tabIndex={tab.id === comparison ? 0 : -1}
            onClick={() => onComparison(tab.id)}
            onKeyDown={onKeyDown}
            className={cn(
              '-mb-px inline-flex cursor-pointer items-center gap-1 border-b-2 px-0.5 pb-1 text-xs font-bold uppercase',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              tab.id === comparison ? 'border-primary text-primary-ink' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <tab.icon size={16} weight="bold" aria-hidden="true" />
            {t(`comparison.${tab.id}`)}
          </button>
        ))}
      </div>
      <div
        id={`comparison-panel-${id(comparison)}`}
        role="tabpanel"
        aria-labelledby={`comparison-tab-${id(comparison)}`}
        data-part={comparison === 'similarity' ? 'similarity' : 'signature'}
      >
        {comparison === 'signature' ? (
          <SignatureFigure name={registration.name} caseId={caseId} registrationId={registration.id} />
        ) : reference || !registration.similarity ? (
          <p className="m-0 text-sm text-muted-foreground">{t('comparison.reference')}</p>
        ) : (
          <SimilarityView similarity={registration.similarity} />
        )}
      </div>
    </div>
  )
}
