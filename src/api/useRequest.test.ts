import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useRequest } from './useRequest'

const late =
  <T>(value: T, ms: number) =>
  (signal: AbortSignal) =>
    new Promise<T>((resolve, reject) => {
      const clock = setTimeout(() => resolve(value), ms)
      signal.addEventListener('abort', () => {
        clearTimeout(clock)
        reject(new Error('aborted'))
      })
    })

describe('useRequest', () => {
  it('fetches on each key, keeps the previous response while loading and drops the one that arrives late', async () => {
    const { result, rerender } = renderHook(({ key, value, ms }) => useRequest(key, late(value, ms)), {
      initialProps: { key: 'a', value: 1, ms: 10 },
    })
    expect(result.current).toMatchObject({ data: undefined, loading: true })
    await waitFor(() => expect(result.current).toMatchObject({ data: 1, loading: false }))

    // A new key (a changed filter): loading, with the previous data on screen.
    rerender({ key: 'b', value: 2, ms: 50 })
    expect(result.current).toMatchObject({ data: 1, loading: true })
    // Before 'b' responds, another key: 'b' is aborted and does not show.
    rerender({ key: 'c', value: 3, ms: 10 })
    await waitFor(() => expect(result.current).toMatchObject({ data: 3, loading: false }))
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)))
    expect(result.current.data).toBe(3)
  })

  it('does not fetch without a key', () => {
    const { result } = renderHook(() => useRequest(undefined, late(1, 1)))
    expect(result.current).toMatchObject({ data: undefined, loading: false })
  })
})
