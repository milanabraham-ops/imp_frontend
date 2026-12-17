import { useEffect } from 'react'
import { jitterMs } from '../lib/jitter'

// Shared background-refresh pattern: load once immediately, then keep quietly refreshing in the
// background. Self-reschedules with setTimeout instead of setInterval so each tick's delay can be
// jittered (see jitter.js) rather than every client firing on the exact same fixed cadence.
export function usePolling(load, intervalMs, deps) {
  useEffect(() => {
    load(false)
    let cancelled = false
    let timer
    const schedule = () => {
      timer = setTimeout(() => {
        if (cancelled) return
        load(true)
        schedule()
      }, jitterMs(intervalMs))
    }
    schedule()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
