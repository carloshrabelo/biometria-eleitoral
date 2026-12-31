import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { storageKey } from './storage'

/** Where a case stands in the triage. */
export type ReviewStatus = 'pending' | 'confirmed' | 'systemError' | 'dismissed'

export const REVIEW_STATUSES: Record<ReviewStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Fraude confirmada',
  systemError: 'Falha do sistema',
  dismissed: 'Descartado',
}

/** A case's review: its status, a note and when it last changed (ISO 8601). */
export type Review = { status: ReviewStatus; note: string; updatedAt: string }

type ReviewsState = {
  reviews: Record<string, Review>
  /** Per case, the positions of the registrations marked as false matches (the biometrics matched another person). */
  falseMatches: Record<string, number[]>
  /** Marks or unmarks a registration of the case as a false match. */
  markFalseMatch: (caseId: string, position: number, falseMatch: boolean) => void
  /** Records the case's status and note; back to pending with no note, the review is dropped. */
  review: (caseId: string, change: Pick<Review, 'status' | 'note'>) => void
}

/** The triage, under the Casos page's key; it used to be under its own name. */
const REVIEWS_KEY = storageKey('cases', 'triage')

/**
 * The triage of the cases, kept in the browser (localStorage) while there is no API to save it. A case without a review
 * is pending.
 */
export const useReviews = create<ReviewsState>()(
  persist(
    (set, get) => ({
      reviews: {},
      falseMatches: {},
      markFalseMatch: (caseId, position, falseMatch) => {
        const { [caseId]: before = [], ...others } = get().falseMatches
        const positions = falseMatch
          ? [...new Set([...before, position])].sort((a, b) => a - b)
          : before.filter((other) => other !== position)
        set({ falseMatches: positions.length ? { ...others, [caseId]: positions } : others })
      },
      review: (caseId, { status, note }) => {
        const { [caseId]: _old, ...others } = get().reviews
        set({
          reviews:
            status === 'pending' && !note.trim() ? others : { ...others, [caseId]: { status, note, updatedAt: new Date().toISOString() } },
        })
      },
    }),
    { name: REVIEWS_KEY, version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)

/** A case's status: the review's, or pending. */
export const statusOf = (reviews: Record<string, Review>, caseId: string): ReviewStatus => reviews[caseId]?.status ?? 'pending'
