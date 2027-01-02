import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { recordPageView } from './api'

/** Listens for the screen changing, and counts a view of each one that is opened. */
export function useRecordPageViews() {
  const { pathname } = useLocation()

  useEffect(() => {
    // The short wait skips addresses that only redirect somewhere else.
    const timer = setTimeout(() => {
      // Only a count: nothing on the screen depends on it, so a failure is ignored.
      recordPageView(pathname).catch(() => {})
    }, 300)
    return () => clearTimeout(timer)
  }, [pathname])
}
