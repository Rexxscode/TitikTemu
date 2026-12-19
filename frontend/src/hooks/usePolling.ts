import { useCallback, useEffect, useRef, useState } from 'react'

interface PollingOptions {
  intervalMs?: number
  enabled?: boolean
  /** Extra dependencies that should trigger an immediate re-fetch. */
  deps?: readonly unknown[]
}

interface PollingResult<T> {
  data: T | null
  error: Error | null
  loading: boolean
  refreshing: boolean
  reload: () => void
  setData: (updater: T | null | ((current: T | null) => T | null)) => void
}

/**
 * Fetches immediately and then keeps data fresh with a lightweight interval.
 * Failed background polls keep the last good data; only the first load flips `loading`.
 */
export function usePolling<T>(fetcher: () => Promise<T>, options: PollingOptions = {}): PollingResult<T> {
  const { intervalMs = 5000, enabled = true, deps = [] } = options
  const [data, setDataState] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState<boolean>(enabled)
  const [refreshing, setRefreshing] = useState(false)
  const [tick, setTick] = useState(0)

  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const hasDataRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const depsKey = JSON.stringify(deps)

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }
    let cancelled = false
    let inFlight = false
    hasDataRef.current = false

    const run = async (initial: boolean) => {
      if (inFlight) return
      inFlight = true
      if (initial) setLoading(true)
      else setRefreshing(true)
      try {
        const next = await fetcherRef.current()
        if (cancelled) return
        hasDataRef.current = true
        setDataState(next)
        setError(null)
      } catch (caught) {
        if (cancelled) return
        if (caught instanceof DOMException && caught.name === 'AbortError') return
        setError(caught instanceof Error ? caught : new Error('Unknown error'))
      } finally {
        inFlight = false
        if (!cancelled) {
          if (initial) setLoading(false)
          setRefreshing(false)
        }
      }
    }

    void run(!hasDataRef.current)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void run(false)
    }, intervalMs)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, depsKey, tick])

  const reload = useCallback(() => setTick((value) => value + 1), [])

  const setData = useCallback((updater: T | null | ((current: T | null) => T | null)) => {
    setDataState((current) => (typeof updater === 'function' ? (updater as (value: T | null) => T | null)(current) : updater))
  }, [])

  return { data, error, loading, refreshing, reload, setData }
}
