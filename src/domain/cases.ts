import type { VoterStatus } from '../data/schema'
import i18n from '../i18n'

/**
 * The registration failure a case points to, comparing each registration with the first one:
 * - `system`: an identical copy (same name and voter ID), a duplication made by the system itself;
 * - `reenrollment`: the same name with another voter ID, the person registered again;
 * - `fraud`: another name for the same biometrics, a sign of fraud.
 * A case takes the most serious failure among its registrations.
 */
export type FailureKind = 'system' | 'reenrollment' | 'fraud'

export const FAILURES: Record<FailureKind, { severity: number }> = {
  system: { severity: 1 },
  reenrollment: { severity: 2 },
  fraud: { severity: 3 },
}

/** The failure's name in the current language ("Indício de fraude"), and its short form ("Fraude"). */
export const failureLabel = (failure: FailureKind) => i18n.t(`common:failures.${failure}.label`)
export const failureShort = (failure: FailureKind) => i18n.t(`common:failures.${failure}.short`)

/** What the rules read from a registration. */
export type RegistrationFacts = { name: string; voterId: string; status: VoterStatus; zoneId: string }

const sameName = (a: RegistrationFacts, b: RegistrationFacts) => a.name.trim().toLowerCase() === b.name.trim().toLowerCase()

/** The failure of a registration compared with the first one of its case. */
export function registrationFailure(first: RegistrationFacts, other: RegistrationFacts): FailureKind {
  if (!sameName(first, other)) return 'fraud'
  return first.voterId === other.voterId ? 'system' : 'reenrollment'
}

/** The case's failure: the most serious one among the registrations after the first. */
export function caseFailure([first, ...others]: RegistrationFacts[]): FailureKind {
  return others
    .map((other) => registrationFailure(first, other))
    .reduce<FailureKind>((worst, failure) => (FAILURES[failure].severity > FAILURES[worst].severity ? failure : worst), 'system')
}

/**
 * How urgent a case is, to review the most serious first: the failure weighs most (100 per severity level), then every
 * extra zone (registrations spread over several zones, 20 each), more than one active (REGULAR) registration (15) and
 * every registration past the second (5 each).
 */
export function casePriority(registrations: RegistrationFacts[]): number {
  const zones = new Set(registrations.map(({ zoneId }) => zoneId)).size
  const active = registrations.filter(({ status }) => status === 'REGULAR').length
  return (
    100 * FAILURES[caseFailure(registrations)].severity +
    20 * (zones - 1) +
    (active > 1 ? 15 : 0) +
    5 * Math.max(0, registrations.length - 2)
  )
}

export type PriorityLevel = 'high' | 'medium' | 'low'
/** The priority bands, from the most urgent. */
export const PRIORITY_ORDER: readonly PriorityLevel[] = ['high', 'medium', 'low']
/** The band's name in the current language ("Alta"). */
export const priorityLabel = (level: PriorityLevel) => i18n.t(`common:priority.${level}`)

/** The priority band: high from 300 (any fraud), medium from 200 (re-enrollment or a spread system copy), else low. */
export const priorityLevel = (priority: number): PriorityLevel => (priority >= 300 ? 'high' : priority >= 200 ? 'medium' : 'low')

/** What a case points to after the triage: a failure, or nothing but false matches (the biometrics matched wrongly). */
export type CaseOutcome = FailureKind | 'falseMatch'

/** The outcome's name in the current language: the failure's, or "Falso duplicado". */
export const outcomeLabel = (outcome: CaseOutcome) =>
  outcome === 'falseMatch' ? i18n.t('common:failures.falseMatch') : failureLabel(outcome)

/**
 * The case without the registrations the analyst marked as false matches (by position; the first one is the reference
 * and stays): its failure and priority worked out again. With no registration left besides the first, the case is a
 * false match, with no priority.
 */
export function reviewedCase(
  registrations: RegistrationFacts[],
  falseMatches: readonly number[] = [],
): { failure: CaseOutcome; priority: number } {
  const kept = registrations.filter((_, position) => position === 0 || !falseMatches.includes(position))
  if (kept.length < 2) return { failure: 'falseMatch', priority: 0 }
  return { failure: caseFailure(kept), priority: casePriority(kept) }
}
