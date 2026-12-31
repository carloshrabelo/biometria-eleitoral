import { type Dispatch, type SetStateAction, useEffect, useState } from 'react'
import { storageKey } from './storage'

/**
 * A page's own filters, kept in localStorage under the page's key (`biometria-eleitoral:<page>:filters`): they come
 * back on the next visit and do not mix with the map's or another page's. Filters added later take their initial value.
 */
export function usePageFilters<T extends object>(page: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const key = storageKey(page, 'filters')
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? { ...initial, ...(JSON.parse(saved) as Partial<T>) } : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked: the filters last for the visit.
    }
  }, [key, value])
  return [value, setValue]
}
