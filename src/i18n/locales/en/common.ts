import type pt from '../pt/common'
import type { Messages } from '../../types'

/** English texts shared by the whole app: the same keys as the Portuguese ones (the compiler checks). */
export default {
  app: {
    title: 'Electoral Biometrics',
    shortTitle: 'Biometrics',
    description: "A map to find duplicates and possible fraud in the voters' biometric registry.",
  },
  nav: {
    label: 'Pages',
    groups: { matching: 'Biometric matching', quality: 'Biometric quality' },
    summary: 'Summary',
    map: 'Map',
    cases: 'Cases',
    ranking: 'Ranking',
    fingers: 'Fingers',
    quality: 'Quality',
  },
  theme: { dark: 'Dark theme' },
  language: { label: 'Language' },
  place: {
    country: 'Brazil',
    regions: { '1': 'North', '2': 'Northeast', '3': 'Southeast', '4': 'South', '5': 'Central-West' },
  },
  drillDown: { label: 'Map drill down', track: 'Map level' },
  panels: {
    side: 'Side panel',
    tabs: 'Panels',
    base: 'Base map',
    legend: 'Legend',
    analysis: 'Analysis',
    dashboard: 'Dashboard',
    filters: 'Filters',
    closeFilters: 'Close the filters',
    filtersApplied_zero: '{{count}} applied',
    filtersApplied_one: '{{count}} applied',
    filtersApplied_other: '{{count}} applied',
  },
  failures: {
    label: 'Failures',
    all: 'All',
    system: { label: 'System duplication', short: 'System' },
    reenrollment: { label: 'Re-enrollment', short: 'Re-enrollment' },
    fraud: { label: 'Sign of fraud', short: 'Fraud' },
    falseMatch: 'False duplicate',
  },
  priority: {
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    of: { high: 'High priority', medium: 'Medium priority', low: 'Low priority' },
  },
  review: { pending: 'Pending', confirmed: 'Fraud confirmed', systemError: 'System failure', dismissed: 'Dismissed' },
  voterStatus: {
    REGULAR: 'Regular',
    CANCELED: 'Canceled',
    SUSPENDED: 'Suspended',
    RELEASED: 'Released',
    NOT_RELEASED: 'Not released',
  },
  qualityVerdict: {
    ok: 'Within the thresholds',
    face: 'Re-enroll the face',
    fingerprints: 'Re-enroll the fingerprints',
    both: 'Re-enroll face and fingerprints',
  },
  zone: 'Zone {{number}}',
  officeName: 'Electoral zone {{number}} ({{municipality}})',
  zoneOfMunicipality: 'Zone {{number}} · {{municipality}}',
  notFound: {
    title: 'Page not found',
    text: 'The address does not match a page of the system.',
    link: 'Go to the map',
  },
} satisfies Messages<typeof pt>
