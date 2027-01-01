import { Bell, BriefcaseBusiness, Building2, CalendarDays, ClipboardList, LayoutDashboard, LifeBuoy, LogOut, Maximize, Minimize, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck, Users, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../../assets/gendiesel-logo.png'
import { Badge } from '../../components/Feedback'
import type { CurrentUser } from '../auth/api'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  managersOnly: boolean
  adminOnly?: boolean
}

/** The sidebar, in labelled groups. A group the user can see nothing in is left out. */
const sections: { label: string; links: NavItem[] }[] = [
  {
    label: 'Main',
    links: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, managersOnly: false },
    ],
  },
  {
    label: 'HR records',
    links: [
      { to: '/employees', label: 'Employees', icon: Users, managersOnly: true },
      { to: '/departments', label: 'Departments', icon: Building2, managersOnly: false },
      { to: '/positions', label: 'Positions', icon: BriefcaseBusiness, managersOnly: false },
      { to: '/leave-types', label: 'Leave request types', icon: CalendarDays, managersOnly: false },
      { to: '/manpower-forms', label: 'Manpower forms', icon: ClipboardList, managersOnly: true },
    ],
  },
  {
    label: 'Administration',
    links: [
      { to: '/roles', label: 'Roles', icon: ShieldCheck, managersOnly: true, adminOnly: true },
    ],
  },
]

interface Props {
  user: CurrentUser
  canManage: boolean
  isAdmin: boolean
  connected: boolean
  /** How many notifications have arrived since signing in. */
  notifications: number
  onSignOut: () => void
  children: ReactNode
}

/** Puts the whole app in full screen, and takes it out again (as Esc does). */
function FullscreenButton() {
  const [active, setActive] = useState(() => document.fullscreenElement !== null)

  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  // Some browsers, such as Safari on iPhone, can't do this.
  if (!document.fullscreenEnabled) return null

  const label = active ? 'Exit full screen' : 'Full screen'
  const Icon = active ? Minimize : Maximize

  const toggle = () => {
    const change = active ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    // The browser may refuse; the button then simply stays as it was.
    change.catch(() => {})
  }

  return (
    <button type="button" title={label} aria-label={label} onClick={toggle}
      className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus">
      <Icon className="size-5" aria-hidden />
    </button>
  )
}

export function AppLayout({ user, canManage, isAdmin, connected, notifications, onSignOut, children }: Props) {
  // Only matters on small screens, where the sidebar slides over the page.
  const [open, setOpen] = useState(false)

  // On wide screens the sidebar can be tucked away. The choice is remembered.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar') === 'collapsed')
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleCollapsed = () => {
    localStorage.setItem('sidebar', collapsed ? 'expanded' : 'collapsed')
    setCollapsed(!collapsed)
  }

  return (
    <div className={`min-h-screen bg-white transition-all ${collapsed ? '' : 'lg:ps-64'}`}>
      {open && (
        <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)} />
      )}

      <aside
        id="sidebar"
        className={`fixed inset-y-0 start-0 z-30 flex w-64 flex-col border-e border-card-line bg-white transition-all ${
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } ${collapsed ? 'lg:invisible lg:-translate-x-full' : 'lg:visible lg:translate-x-0'}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-x-2 border-b border-card-line px-3">
          <span className="flex flex-1 justify-center">
            <img src={logo} alt="Gendiesel Philippines Inc." className="h-12 w-auto max-w-full" />
          </span>
          <button type="button" aria-label="Close menu" className="text-gray-500 lg:hidden"
            onClick={() => setOpen(false)}>
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-4 overflow-y-auto p-3" aria-label="Main">
          {sections.map((section) => {
            const visible = section.links.filter(
              (link) => (canManage || !link.managersOnly) && (isAdmin || !link.adminOnly))
            if (visible.length === 0) return null

            return (
              <div key={section.label} role="group" aria-label={section.label} className="flex flex-col gap-1">
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  {section.label}
                </p>
                {visible.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-400 ${
                        isActive ? 'bg-gray-100' : 'hover:bg-gray-50'
                      }`
                    }>
                    <Icon className="size-5 shrink-0 text-gray-500" aria-hidden />
                    {label}
                  </NavLink>
                ))}
              </div>
            )
          })}
        </nav>
        <hr className="mt-auto border-card-line" />
        <div className="flex flex-col gap-1 p-3">
          <NavLink to="/help" onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-400 ${
                isActive ? 'bg-gray-100' : 'hover:bg-gray-50'
              }`
            }>
            <LifeBuoy className="size-5 shrink-0 text-gray-500" aria-hidden />
            Help and support
          </NavLink>
          <button type="button" onClick={onSignOut}
            className="flex w-full items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 hover:text-red-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-400">
            <LogOut className="size-5 shrink-0" aria-hidden />
            Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-card-line bg-card px-4">
        <button type="button" aria-label="Open menu" className="text-foreground lg:hidden"
          onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </button>
        <button type="button" onClick={toggleCollapsed} aria-controls="sidebar" aria-expanded={!collapsed}
          aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'} title={collapsed ? 'Show sidebar' : 'Hide sidebar'}
          className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus lg:inline-flex">
          <CollapseIcon className="size-5" aria-hidden />
        </button>
        <div className="ms-auto flex min-w-0 items-center justify-end gap-3 text-sm">
          <Badge tone={connected ? 'success' : 'neutral'}>Live updates {connected ? 'on' : 'off'}</Badge>
          <FullscreenButton />
          <Link to="/" title="Notifications" aria-label={`Notifications: ${notifications} new`}
            className="relative shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus">
            <Bell className="size-5" aria-hidden />
            {notifications > 0 && (
              <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
                {notifications > 9 ? '9+' : notifications}
              </span>
            )}
          </Link>
          <span className="truncate text-foreground" title={user.roles.join(', ')}>
            {user.firstName} {user.lastName}
          </span>
        </div>
      </header>

      <main className="flex w-full flex-col gap-4 p-8">{children}</main>
    </div>
  )
}
