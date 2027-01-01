import { Plus } from 'lucide-react'
import { Link } from 'react-router'

interface Props {
  /** The page heading. */
  label: string
  /** Route of the add view; without it there is no button. */
  url?: string
  /** What the button says. */
  buttonLabel?: string
}

/** A page heading with a primary button at its far end that opens the add view. */
export function PageHeader({ label, url, buttonLabel = 'Add new' }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-foreground">{label}</h1>
      {url && (
        <Link to={url}
          className="inline-flex items-center gap-x-2 rounded-lg border border-transparent bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover focus:outline-hidden focus:ring-2 focus:ring-primary-focus">
          <Plus className="size-4" aria-hidden />
          {buttonLabel}
        </Link>
      )}
    </div>
  )
}
