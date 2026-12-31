/**
 * The keys of what the app keeps in localStorage: one per page and subject, under the app's prefix, so one page's state
 * never overwrites another's (`biometria-eleitoral:map`, `biometria-eleitoral:cases:filters`…).
 */
export const storageKey = (...parts: string[]) => ['biometria-eleitoral', ...parts].join(':')
