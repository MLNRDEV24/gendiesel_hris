import { Search } from 'lucide-react'
import { Checkbox } from './Fields'

interface Props {
  search: string
  onSearch: (value: string) => void
  showInactive: boolean
  /** Omit to leave out the inactive filter. */
  onShowInactive?: (value: boolean) => void
  rowsPerPage: number
  onRowsPerPage: (value: number) => void
}

/** The search box, inactive filter and rows-per-page choice above a table. */
export function TableToolbar({ search, onSearch, showInactive, onShowInactive, rowsPerPage, onRowsPerPage }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground-1"
          aria-hidden />
        <input type="search" aria-label="Search" placeholder="Search…" value={search} maxLength={100}
          onChange={(event) => onSearch(event.target.value)}
          className="block w-full rounded-lg border-layer-line bg-layer py-2 pe-3 ps-9 text-sm text-foreground placeholder:text-muted-foreground-1 focus:border-primary-focus focus:ring-primary-focus" />
      </div>
      {onShowInactive && (
        <Checkbox label="Show inactive" checked={showInactive}
          onChange={(event) => onShowInactive(event.target.checked)} />
      )}
      <label className="ms-auto inline-flex items-center gap-x-2 text-sm text-muted-foreground-1">
        Rows per page
        <select value={rowsPerPage} onChange={(event) => onRowsPerPage(Number(event.target.value))}
          className="rounded-lg border-layer-line bg-layer py-2 pe-9 ps-3 text-sm text-foreground focus:border-primary-focus focus:ring-primary-focus">
          {[10, 25, 50, 100].map((rows) => <option key={rows} value={rows}>{rows}</option>)}
        </select>
      </label>
    </div>
  )
}
