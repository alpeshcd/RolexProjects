import { useCallback, useEffect, useRef, useState } from 'react'

// Fetches now, then every `intervalMs` while the tab is visible, and at once when
// a hidden tab comes back. A slow response never overlaps the next request.
// Changing `key` starts over.
export function usePolling<T>(fetcher: () => Promise<T>, intervalMs: number, key: unknown = null) {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const fetcherRef = useRef(fetcher)
    fetcherRef.current = fetcher
    const [tick, setTick] = useState(0)
    const lastKey = useRef(key)

    useEffect(() => {
        let cancelled = false
        let timer: number | undefined
        // The first fetch runs even in a background tab, so it isn't left empty
        let started = false
        let busy = false
        // A new key is a different thing to show; reload() keeps the old data on screen
        if (lastKey.current !== key) {
            lastKey.current = key
            setData(null)
            setError(null)
            setLoading(true)
        }

        const run = async () => {
            if (busy || (document.hidden && started)) return
            started = true
            busy = true
            window.clearTimeout(timer)
            try {
                const result = await fetcherRef.current()
                if (cancelled) return
                setData(result)
                setError(null)
            } catch (e) {
                if (cancelled) return
                setError(e instanceof Error ? e.message : 'Something went wrong')
            } finally {
                busy = false
                if (!cancelled) {
                    setLoading(false)
                    timer = window.setTimeout(run, intervalMs)
                }
            }
        }
        const onVisible = () => {
            if (!document.hidden) run()
        }
        run()
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            cancelled = true
            document.removeEventListener('visibilitychange', onVisible)
            window.clearTimeout(timer)
        }
    }, [intervalMs, key, tick])

    const reload = useCallback(() => setTick((t) => t + 1), [])
    // Until the effect above has run for a new key, the state still belongs to the old one
    const stale = lastKey.current !== key
    return { data: stale ? null : data, error: stale ? null : error, loading: stale || loading, reload, setData }
}
