import { CircleUserRound, LogOut, Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { CurrentUser } from '../auth/api'

const item =
  'flex w-full items-center gap-x-3 rounded-lg px-3 py-2 text-sm font-medium focus:outline-hidden focus-visible:ring-2'

/** The profile icon in the top bar, which opens a menu with the account's links. */
export function ProfileMenu({ user, onSignOut }: { user: CurrentUser; onSignOut: () => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  // Closes on a click or focus anywhere else, and on Esc.
  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const name = `${user.firstName} ${user.lastName}`

  return (
    <div ref={root} className="relative shrink-0">
      <button ref={button} type="button" title={name} aria-label={`Account menu for ${name}`}
        aria-expanded={open} aria-controls="profile-menu" onClick={() => setOpen(!open)}
        className="flex rounded-full p-1.5 text-gray-500 hover:bg-gray-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus">
        <CircleUserRound className="size-6" aria-hidden />
      </button>

      {open && (
        <div id="profile-menu"
          className="absolute end-0 top-full mt-2 w-56 rounded-xl border border-card-line bg-white p-1.5 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-foreground">{name}</p>
            <p className="truncate text-xs text-muted-foreground-1">{user.email}</p>
          </div>
          <hr className="my-1 border-card-line" />
          <Link to="/settings" onClick={() => setOpen(false)}
            className={`${item} text-gray-700 hover:bg-gray-100 focus-visible:ring-gray-400`}>
            <Settings className="size-4 shrink-0 text-gray-500" aria-hidden />
            Settings
          </Link>
          <hr className="my-1 border-card-line" />
          <button type="button" onClick={onSignOut}
            className={`${item} text-red-600 hover:bg-red-100 hover:text-red-700 focus-visible:ring-red-400`}>
            <LogOut className="size-4 shrink-0" aria-hidden />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
