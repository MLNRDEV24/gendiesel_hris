import { Bell, BriefcaseBusiness, Building2, CalendarClock, CalendarDays, ClipboardList, Eye, FileCheck, LayoutDashboard, LifeBuoy, LogOut, Maximize, Minimize, Menu, ScrollText, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, Users, Wallet, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../../assets/gendiesel-logo.png'
import { Badge } from '../../components/Feedback'
import type { CurrentUser } from '../auth/api'
import { PageSearch } from './PageSearch'
import { ProfileMenu } from './ProfileMenu'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  managersOnly: boolean
  adminOnly?: boolean
  /** For those who handle manpower requests: admins, HR and the Manager role. */
  requestersOnly?: boolean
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
      { to: '/leave-requests', label: 'Leave requests', icon: CalendarClock, managersOnly: false },
      { to: '/leave-balances', label: 'Leave balances', icon: Wallet, managersOnly: false },
      { to: '/manpower-forms', label: 'Manpower forms', icon: ClipboardList, managersOnly: false, requestersOnly: true },
      { to: '/onboarding', label: 'Onboarding', icon: FileCheck, managersOnly: false },
    ],
  },
  {
    label: 'Administration',
    links: [
      { to: '/roles', label: 'Roles', icon: ShieldCheck, managersOnly: true, adminOnly: true },
      { to: '/audit-logs', label: 'Audit log', icon: ScrollText, managersOnly: true, adminOnly: true },
      { to: '/page-views', label: 'Page views', icon: Eye, managersOnly: true, adminOnly: true },
    ],
  },
]

interface Props {
  user: CurrentUser
  canManage: boolean
  canRequest: boolean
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

export function AppLayout({ user, canManage, canRequest, isAdmin, connected, notifications, onSignOut, children }: Props) {
  // Only matters on small screens, where the sidebar slides over the page.
  const [open, setOpen] = useState(false)

  // On wide screens the sidebar can be shrunk to a strip of icons. The choice is remembered.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar') === 'collapsed')
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleCollapsed = () => {
    localStorage.setItem('sidebar', collapsed ? 'expanded' : 'collapsed')
    setCollapsed(!collapsed)
  }
  /** Classes for the shrunken sidebar. Each starts with `lg:`, so small screens keep the full one. */
  const mini = (classes: string) => (collapsed ? classes : '')
  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  // What this user can open, shared by the sidebar and the search field.
  const visibleSections = sections
    .map((section) => ({
      ...section,
      links: section.links.filter(
        (link) => (canManage || !link.managersOnly) && (isAdmin || !link.adminOnly)
          && (canRequest || !link.requestersOnly)),
    }))
    .filter((section) => section.links.length > 0)
  const pages = [
    ...visibleSections.flatMap((section) => section.links),
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '/help', label: 'Help and support', icon: LifeBuoy },
  ]

  return (
    <div className={`min-h-screen bg-white transition-all ${collapsed ? 'lg:ps-16' : 'lg:ps-64'}`}>
      {open && (
        <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)} />
      )}

      <aside
        id="sidebar"
        className={`fixed inset-y-0 start-0 z-30 flex w-64 flex-col border-e border-card-line bg-white transition-all lg:visible lg:translate-x-0 ${
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } ${mini('lg:w-16')}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-x-2 border-b border-card-line px-3">
          <span className="flex flex-1 justify-center">
            <img src={logo} alt="Gendiesel Philippines Inc." className={`h-12 w-auto max-w-full ${mini('lg:hidden')}`} />
            {/* The same picture cut down to the emblem on its left. */}
            <img src={logo} alt="Gendiesel Philippines Inc."
              className={`hidden h-11 w-[33px] max-w-none object-cover object-left ${mini('lg:block')}`} />
          </span>
          <button type="button" aria-label="Close menu" className="text-gray-500 lg:hidden"
            onClick={() => setOpen(false)}>
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-4 overflow-y-auto p-3" aria-label="Main">
          {visibleSections.map((section) => (
            <div key={section.label} role="group" aria-label={section.label} className="flex flex-col gap-1">
              <p className={`px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-400 ${mini('lg:hidden')}`}>
                {section.label}
              </p>
              {section.links.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} title={collapsed ? label : undefined}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-400 ${mini('lg:justify-center lg:px-0')} ${
                      isActive ? 'bg-gray-100' : 'hover:bg-gray-50'
                    }`
                  }>
                  <Icon className="size-5 shrink-0 text-gray-500" aria-hidden />
                  <span className={mini('lg:sr-only')}>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <hr className="mt-auto border-card-line" />
        <div className="flex flex-col gap-1 p-3">
          <NavLink to="/help" title={collapsed ? 'Help and support' : undefined} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-400 ${mini('lg:justify-center lg:px-0')} ${
                isActive ? 'bg-gray-100' : 'hover:bg-gray-50'
              }`
            }>
            <LifeBuoy className="size-5 shrink-0 text-gray-500" aria-hidden />
            <span className={mini('lg:sr-only')}>Help and support</span>
          </NavLink>
          <button type="button" title={collapsed ? 'Sign out' : undefined} onClick={onSignOut}
            className={`flex w-full items-center gap-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 hover:text-red-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-400 ${mini('lg:justify-center lg:px-0')}`}>
            <LogOut className="size-5 shrink-0" aria-hidden />
            <span className={mini('lg:sr-only')}>Sign out</span>
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-card-line bg-card px-4">
        {/* Left: shows or shrinks the sidebar. */}
        <div className="flex shrink-0 items-center">
          <button type="button" aria-label="Open menu" className="text-foreground lg:hidden"
            onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>
          <button type="button" onClick={toggleCollapsed} aria-controls="sidebar" aria-expanded={!collapsed}
            aria-label={toggleLabel} title={toggleLabel}
            className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus lg:inline-flex">
            <CollapseIcon className="size-5" aria-hidden />
          </button>
        </div>

        {/* Middle: search for a page. */}
        <div className="flex min-w-0 flex-1 justify-center">
          <PageSearch pages={pages} />
        </div>

        {/* Right: live status, full screen, notifications and the account. */}
        <div className="flex shrink-0 items-center gap-1 text-sm sm:gap-3">
          <span className="hidden md:inline-flex">
            <Badge tone={connected ? 'success' : 'neutral'}>Live updates {connected ? 'on' : 'off'}</Badge>
          </span>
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
          <ProfileMenu user={user} onSignOut={onSignOut} />
        </div>
      </header>

      <main className="flex w-full flex-col gap-4 p-8">{children}</main>
    </div>
  )
}
