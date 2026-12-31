import { useEffect, useEffectEvent, useState } from 'react'

export type RequestState<T> = {
  /**
   * The last response; when the key changes, the previous one stays until the new one arrives (so the screen does not
   * flicker).
   */
  data: T | undefined
  /** A request in progress (the first one or a new one, after the key changes). */
  loading: boolean
  error: unknown
}

/**
 * Makes the request on every new key (the key includes the filters: changing a filter fetches again). A response that
 * arrives after another key is dropped (the request is aborted).
 */
export function useRequest<T>(key: string | undefined, request: (signal: AbortSignal) => Promise<T>): RequestState<T> {
  const [requestState, setRequestState] = useState<{ key?: string; data?: T; error?: unknown }>({})
  // The key describes the whole request; `request` (new on every render) does not trigger another one.
  const run = useEffectEvent((signal: AbortSignal) => request(signal))
  useEffect(() => {
    if (key === undefined) return
    const controller = new AbortController()
    run(controller.signal).then(
      (data) => setRequestState({ key, data }),
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setRequestState((antes) => ({ key, data: antes.data, error }))
      },
    )
    return () => controller.abort()
  }, [key])
  return {
    data: key === undefined ? undefined : requestState.data,
    loading: key !== undefined && requestState.key !== key,
    error: requestState.key === key ? requestState.error : undefined,
  }
}
