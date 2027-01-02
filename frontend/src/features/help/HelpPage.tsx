import { BriefcaseBusiness, CalendarClock, ChevronDown, ClipboardList, LifeBuoy, Search, Table, UserPlus, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'

const topics: { title: string; icon: LucideIcon; managersOnly: boolean; requestersOnly?: boolean; steps: string[] }[] = [
  {
    title: 'Add an employee',
    icon: BriefcaseBusiness,
    managersOnly: true,
    steps: [
      'Add the department and the position first: each employee needs both.',
      'Open Employees, choose Add employee, fill in the form and save.',
    ],
  },
  {
    title: 'Give an employee an account',
    icon: UserPlus,
    managersOnly: true,
    steps: [
      'An admin can pick an account role and password while adding the employee.',
      'For an existing employee, choose Create in the Account column of the Employees list.',
      'Set a password and a role. The employee signs in with the email on their record.',
    ],
  },
  {
    title: 'Manpower forms',
    icon: ClipboardList,
    managersOnly: false,
    requestersOnly: true,
    steps: [
      'Open Manpower forms and choose Add form to request a position.',
      'Edit a form to mark it Approved or Rejected.',
    ],
  },
  {
    title: 'File for leave',
    icon: CalendarClock,
    managersOnly: false,
    steps: [
      'Open Leave requests and choose File for leave.',
      'Pick the leave type, add each date and save. Your manager is notified.',
      'You can change or cancel a request while it is pending. Your manager, HR or an admin approves it.',
    ],
  },
  {
    title: 'Work with tables',
    icon: Table,
    managersOnly: false,
    steps: [
      'Type in the search box to filter the list, and choose how many rows to show.',
      'Drag a column header, or focus it and use the arrow keys, to move the column.',
      'Deactivating hides a record without deleting it. Tick Show inactive to see it again.',
    ],
  },
]

export function HelpPage({ canManage, canRequest }: { canManage: boolean; canRequest: boolean }) {
  const [search, setSearch] = useState('')
  const wanted = search.trim().toLowerCase()
  const matches = topics.filter((topic) =>
    (canManage || !topic.managersOnly) && (canRequest || !topic.requestersOnly) &&
    [topic.title, ...topic.steps].some((text) => text.toLowerCase().includes(wanted)))

  return (
    <>
      <PageHeader label="Help and support" />

      <div className="relative w-full">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground-1"
          aria-hidden />
        <input type="search" aria-label="Search help topics" placeholder="Search help topics…" value={search}
          maxLength={100} onChange={(event) => setSearch(event.target.value)}
          className="block w-full rounded-lg border-layer-line bg-layer py-2.5 pe-3 ps-9 text-sm text-foreground placeholder:text-muted-foreground-1 focus:border-primary-focus focus:ring-primary-focus" />
      </div>

      {matches.length > 0 ? (
        <div className="divide-y divide-card-divider rounded-xl border border-card-line bg-card shadow-2xs">
          {matches.map(({ title, icon: Icon, steps }) => (
            // A search opens what it finds, so the matching step can be seen.
            <details key={title} open={wanted ? true : undefined} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-x-2 px-4 py-3 font-semibold text-foreground focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus md:px-5 [&::-webkit-details-marker]:hidden">
                <Icon className="size-5 shrink-0 text-muted-foreground-1" aria-hidden />
                {title}
                <ChevronDown className="ms-auto size-4 shrink-0 text-muted-foreground-1 transition-transform group-open:rotate-180"
                  aria-hidden />
              </summary>
              <ul className="list-disc space-y-1 px-4 pb-4 ps-9 text-sm text-foreground md:px-5 md:ps-10">
                {steps.map((step) => <li key={step}>{step}</li>)}
              </ul>
            </details>
          ))}
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground-1">No help topics found.</p>
      )}

      <Card title="Still stuck?" icon={LifeBuoy}>
        <p className="text-sm text-foreground">
          Contact your system administrator or the HR department. Say which page you were on and what the
          message said.
        </p>
      </Card>
    </>
  )
}
