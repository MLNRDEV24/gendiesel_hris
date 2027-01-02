import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

export interface Crumb {
  label: string
  /** Omit for the page being shown. */
  to?: string
}

/** Where the page sits, starting from the dashboard. The last crumb is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const crumbs: Crumb[] = [{ label: 'Dashboard', to: '/' }, ...items]

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1 text-sm">
        {crumbs.map(({ label, to }, index) => (
          <li key={label} className="inline-flex items-center gap-x-1">
            {index > 0 && <ChevronRight className="size-4 shrink-0 text-gray-400" aria-hidden />}
            {to ? (
              <Link to={to} className="rounded-sm text-muted-foreground-1 hover:text-primary hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus">
                {label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-foreground">{label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
