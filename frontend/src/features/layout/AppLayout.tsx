import { BriefcaseBusiness, Building2, ClipboardList, LayoutDashboard, LogOut, Menu, Users, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import logoIcon from '../../assets/gendiesel-icon.png'
import { Badge } from '../../components/Feedback'
import { IconTile } from '../../components/IconTile'
import type { CurrentUser } from '../auth/api'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, color: 'cyan' as const, managersOnly: false },
  { to: '/employees', label: 'Employees', icon: Users, color: 'blue' as const, managersOnly: true },
  { to: '/departments', label: 'Departments', icon: Building2, color: 'violet' as const, managersOnly: false },
  { to: '/positions', label: 'Positions', icon: BriefcaseBusiness, color: 'emerald' as const, managersOnly: false },
  { to: '/manpower-forms', label: 'Manpower forms', icon: ClipboardList, color: 'amber' as const, managersOnly: true },
]

interface Props {
  user: CurrentUser
  canManage: boolean
  connected: boolean
  onSignOut: () => void
  children: ReactNode
}

export function AppLayout({ user, canManage, connected, onSignOut, children }: Props) {
  // Only matters on small screens, where the sidebar slides over the page.
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen lg:ps-64">
      {open && (
        <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 start-0 z-30 flex w-64 flex-col border-e border-card-line bg-card transition-all lg:visible lg:translate-x-0 ${
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <span className="flex items-center gap-x-2 text-lg font-semibold text-foreground">
            <img src={logoIcon} alt="" className="size-9 shrink-0 object-contain" />
            Gendiesel HRIS
          </span>
          <button type="button" aria-label="Close menu" className="text-muted-foreground-1 lg:hidden"
            onClick={() => setOpen(false)}>
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 px-3" aria-label="Main">
          {links.filter((link) => canManage || !link.managersOnly).map(({ to, label, icon, color }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-x-3 rounded-lg px-2 py-1.5 text-sm font-medium text-foreground focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus ${
                  isActive ? 'bg-muted' : 'hover:bg-layer-hover'
                }`
              }>
              <IconTile icon={icon} color={color} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto p-3">
          <button type="button" onClick={onSignOut}
            className="flex w-full items-center gap-x-3 rounded-lg px-2 py-1.5 text-sm font-medium text-destructive hover:bg-layer-hover focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus">
            <IconTile icon={LogOut} color="red" />
            Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-card-line bg-card px-4 py-3">
        <button type="button" aria-label="Open menu" className="text-foreground lg:hidden"
          onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </button>
        <div className="ms-auto flex flex-wrap items-center justify-end gap-3 text-sm">
          <Badge tone={connected ? 'success' : 'neutral'}>Live updates {connected ? 'on' : 'off'}</Badge>
          <span className="text-foreground">
            {user.firstName} {user.lastName} ({user.roles.join(', ')})
          </span>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">{children}</main>
    </div>
  )
}
