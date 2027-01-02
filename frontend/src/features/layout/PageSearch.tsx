import { Search, type LucideIcon } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'

export interface Page {
  to: string
  label: string
  icon: LucideIcon
}

/** The search field in the top bar: type part of a page's name, then press Enter or click it. */
export function PageSearch({ pages }: { pages: Page[] }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  // Which match the arrow keys are on.
  const [active, setActive] = useState(0)

  const wanted = query.trim().toLowerCase()
  const matches = pages.filter((page) => page.label.toLowerCase().includes(wanted))

  const close = () => {
    setQuery('')
    setOpen(false)
    setActive(0)
  }

  const go = (page: Page) => {
    close()
    navigate(page.to)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (matches.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + matches.length) % matches.length)
    } else if (event.key === 'Enter' && open && matches[active]) {
      event.preventDefault()
      go(matches[active])
    }
  }

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
      <input type="text" role="combobox" aria-label="Search pages" aria-expanded={open} aria-controls="page-search-results"
        aria-activedescendant={open && matches[active] ? `page-search-${active}` : undefined}
        placeholder="Search pages…" autoComplete="off" value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onKeyDown={onKeyDown}
        className="w-full rounded-lg border border-card-line bg-white py-2 ps-9 pe-3 text-sm text-foreground placeholder:text-gray-400 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus" />

      {open && (
        <ul id="page-search-results" role="listbox" aria-label="Pages"
          className="absolute inset-x-0 top-full mt-2 max-h-80 overflow-y-auto rounded-xl border border-card-line bg-white p-1.5 shadow-lg">
          {matches.map((page, index) => (
            <li key={page.to} id={`page-search-${index}`} role="option" aria-selected={index === active}
              // Keeps the field focused, so the list is still there when the click lands.
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(page)}
              className={`flex cursor-pointer items-center gap-x-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 ${
                index === active ? 'bg-gray-100' : ''
              }`}>
              <page.icon className="size-4 shrink-0 text-gray-500" aria-hidden />
              {page.label}
            </li>
          ))}
          {matches.length === 0 && (
            <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground-1">No pages found.</li>
          )}
        </ul>
      )}
    </div>
  )
}
