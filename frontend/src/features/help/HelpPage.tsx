import { BriefcaseBusiness, CalendarClock, ClipboardList, LifeBuoy, Table, UserPlus, type LucideIcon } from 'lucide-react'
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
  return (
    <>
      <PageHeader label="Help and support" />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {topics.filter((topic) => (canManage || !topic.managersOnly) && (canRequest || !topic.requestersOnly)).map(({ title, icon, steps }) => (
          <Card key={title} title={title} icon={icon}>
            <ul className="list-disc space-y-1 ps-5 text-sm text-foreground">
              {steps.map((step) => <li key={step}>{step}</li>)}
            </ul>
          </Card>
        ))}
      </div>

      <Card title="Still stuck?" icon={LifeBuoy}>
        <p className="text-sm text-foreground">
          Contact your system administrator or the HR department. Say which page you were on and what the
          message said.
        </p>
      </Card>
    </>
  )
}
