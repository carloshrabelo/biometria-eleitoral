import type pt from '../pt/fingers'
import type { Messages } from '../../types'

/** English texts of the fingers namespace: the same keys as the Portuguese one (the compiler checks). */
export default {
  title: 'Fingers',
  description:
    'In each case, the registrations after the first compared with it, finger by finger: a finger matches from a similarity of {{threshold}}. Simulated values.',
  reading:
    'How to read it: a system copy is the same collection copied, and matches on all ten fingers and the face. A re-enrollment is the same person collected again: it matches on most fingers, with a similar face. A sign of fraud matches on some fingers with another face and another name.',
  fingerName: '{{hand}} {{finger}}',
  loading: 'Loading the comparisons…',
  empty: 'No registration with these filters.',
  count_zero: '{{formatted}} registrations compared',
  count_one: '{{formatted}} registration compared',
  count_other: '{{formatted}} registrations compared',
  filters: {
    label: 'Filters',
    region: 'Region',
    state: 'State',
    kind: 'Case kind',
    all: 'All',
    allStates: 'All',
    kinds: { duplicate: 'Duplicate', plurality: 'Plurality' },
  },
  totals: {
    title: 'Totals',
    registrations: 'Registrations compared',
    matchedAverage: 'Matched fingers, on average',
    strong: 'With {{fingers}} fingers or more',
    faceAverage: 'Face similarity, on average',
  },
  byFinger: {
    title: 'Occurrences by fingerprint',
    description: 'How many registrations matched on each finger, by failure kind.',
    chart: 'Registrations that matched on each finger, by failure kind',
    finger: 'Finger',
    caption: 'Registrations that matched on each finger, by failure kind',
    total: 'Total',
    share: 'Of the registrations',
  },
  distribution: {
    title: 'Total fingerprints',
    description: 'How many registrations matched on 0, 1, … up to 10 fingers, by failure kind.',
    chart: 'Registrations by number of matched fingers, by failure kind',
    matched: 'Matched fingers',
  },
  exportCsv: 'Export CSV',
  fileName: 'occurrences-by-fingerprint.csv',
} satisfies Messages<typeof pt>
