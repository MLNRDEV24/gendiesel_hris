import { Button } from './Button'

interface Props {
  label: string
  page: number
  totalPages: number
  totalCount: number
  onChange: (page: number) => void
}

export function Pagination({ label, page, totalPages, totalCount, onChange }: Props) {
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label={label}>
      <span className="text-sm text-muted-foreground-1">
        Page {page} of {totalPages} ({totalCount} total)
      </span>
      <div className="flex gap-x-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
