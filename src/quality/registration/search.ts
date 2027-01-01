import type { QualityRecord } from '../../data/qualityRecords'
import { GOOD_FINGERS_NEEDED, goodFingers, QUALITY_THRESHOLD } from '../../domain/biometrics'

/** The search starts from this many characters (letters or digits). */
export const MIN_QUERY = 3

/** Text compared without case or accents: "JOSÉ" finds "José" and "jose". */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** The query, as the search reads it: the digits of a voter ID (with or without dots, spaces or dashes) or a name. */
export function parseQuery(query: string): { kind: 'voterId'; digits: string } | { kind: 'name'; text: string } | undefined {
  const text = fold(query).replace(/\s+/g, ' ')
  if (/^[\d\s.\-/]+$/.test(text)) {
    const digits = text.replace(/\D/g, '')
    return digits.length >= MIN_QUERY ? { kind: 'voterId', digits } : undefined
  }
  return text.replace(/[^\p{L}\d]/gu, '').length >= MIN_QUERY ? { kind: 'name', text } : undefined
}

/**
 * The registrations matching the query, by name (any part of it) or voter ID (any part of its digits): the names
 * starting with the query first, then by name; at most `limit`, with the count of all. Undefined for a short query.
 */
export function searchRegistrations(records: QualityRecord[], query: string, limit = 20) {
  const parsed = parseQuery(query)
  if (!parsed) return undefined
  const matches =
    parsed.kind === 'voterId'
      ? records.filter((record) => record.voterId.includes(parsed.digits))
      : records.filter((record) => fold(record.name).includes(parsed.text))
  const starts = (record: QualityRecord) =>
    parsed.kind === 'voterId' ? record.voterId.startsWith(parsed.digits) : fold(record.name).startsWith(parsed.text)
  matches.sort((a, b) => Number(starts(b)) - Number(starts(a)) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  return { total: matches.length, results: matches.slice(0, limit) }
}

/** How far a collection falls below the thresholds: the face and the good fingerprints, each against its own. */
const shortfall = (record: QualityRecord) =>
  Math.max(0, QUALITY_THRESHOLD.face - record.quality.face) + 10 * Math.max(0, GOOD_FINGERS_NEEDED - goodFingers(record.quality))

/** The worst collections, as examples to open before searching. */
export const worstCollections = (records: QualityRecord[], count = 5) =>
  [...records].sort((a, b) => shortfall(b) - shortfall(a) || a.id.localeCompare(b.id)).slice(0, count)
