import { useEffect, useState } from 'react'

/** What a list screen is showing: page, search, rows per page and whether inactive rows are included. */
export function useListParams() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sentSearch, setSentSearch] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [showInactive, setShowInactive] = useState(false)

  // Ask the server once typing pauses, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => setSentSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  // Anything that changes which rows match goes back to the first page.
  const fromFirstPage = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setPage(1)
  }

  return {
    page,
    setPage,
    search,
    setSearch: fromFirstPage(setSearch),
    rowsPerPage,
    setRowsPerPage: fromFirstPage(setRowsPerPage),
    showInactive,
    setShowInactive: fromFirstPage(setShowInactive),
    params: { page, rowsPerPage, search: sentSearch || undefined, includeInactive: showInactive },
  }
}
