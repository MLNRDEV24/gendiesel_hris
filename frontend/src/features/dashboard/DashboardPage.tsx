import { Bell, Building2, CalendarDays, CircleCheck, CircleX, ClipboardList, Clock, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../components/Card'
import { Alert, Spinner } from '../../components/Feedback'
import { PageHeader } from '../../components/PageHeader'
import { errorMessage } from '../../helpers/errorMessage'
import { useDashboardSummary, type CountByLabel } from './api'
import { ChartCard } from './ChartCard'
import { CategoryBars, MonthlyColumns } from './charts'

/** Status colours are reserved for state, and always paired with an icon and a name. */
const statuses: Record<string, { color: string; icon: LucideIcon }> = {
  Pending: { color: 'var(--chart-warning)', icon: Clock },
  Approved: { color: 'var(--chart-good)', icon: CircleCheck },
  Rejected: { color: 'var(--chart-critical)', icon: CircleX },
}

const MAX_DEPARTMENTS = 8

/** Keeps the chart readable by combining the smallest departments. */
function foldSmallest(rows: CountByLabel[]) {
  if (rows.length <= MAX_DEPARTMENTS) return rows
  const rest = rows.slice(MAX_DEPARTMENTS - 1)
  return [
    ...rows.slice(0, MAX_DEPARTMENTS - 1),
    { label: `Other (${rest.length})`, count: rest.reduce((sum, row) => sum + row.count, 0) },
  ]
}

interface StatTileProps {
  label: string
  value: number
  to: string
  icon: LucideIcon
}

function StatTile({ label, value, to, icon: Icon }: StatTileProps) {
  return (
    <Link to={to}
      className="flex items-center gap-4 rounded-xl border border-card-line bg-card p-4 shadow-2xs hover:bg-layer-hover focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus md:p-5">
      <Icon className="size-8 shrink-0 text-muted-foreground-1" aria-hidden />
      <span>
        <span className="block text-sm text-muted-foreground-1">{label}</span>
        <span className="mt-1 block text-3xl font-semibold text-foreground">{value.toLocaleString()}</span>
      </span>
    </Link>
  )
}

function Summary() {
  const summary = useDashboardSummary()

  if (summary.isPending) return <Spinner label="Loading dashboard…" />
  if (summary.isError) return <Alert>{errorMessage(summary.error)}</Alert>

  const data = summary.data

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Active employees" value={data.activeEmployees} to="/employees" icon={Users} />
        <StatTile label="Departments" value={data.activeDepartments} to="/departments" icon={Building2} />
        <StatTile label="Pending manpower forms" value={data.pendingManpowerForms} to="/manpower-forms"
          icon={ClipboardList} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="Employees by department" icon={Building2} rows={data.employeesByDepartment}
          labelHeader="Department" countHeader="Employees" emptyText="No employees yet.">
          <CategoryBars rows={foldSmallest(data.employeesByDepartment)} unit="Employees" />
        </ChartCard>

        <ChartCard title="Manpower forms by status" icon={ClipboardList} rows={data.manpowerFormsByStatus}
          labelHeader="Status" countHeader="Forms" emptyText="No manpower forms yet.">
          <CategoryBars unit="Forms"
            rows={data.manpowerFormsByStatus.map((row) => ({ ...row, fill: statuses[row.label]?.color }))} />
          <ul className="flex flex-wrap gap-4 text-sm text-foreground">
            {Object.entries(statuses).map(([label, { color, icon: Icon }]) => (
              <li key={label} className="flex items-center gap-x-1.5">
                <Icon className="size-4" style={{ color }} aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </ChartCard>
      </div>

      <ChartCard title="Hires in the last 12 months" icon={CalendarDays} rows={data.hiresByMonth}
        labelHeader="Month" countHeader="Active employees hired" emptyText="No hires in the last 12 months.">
        <MonthlyColumns rows={data.hiresByMonth} unit="Hired" />
      </ChartCard>
    </>
  )
}

export function DashboardPage({ canManage, messages }: { canManage: boolean; messages: string[] }) {
  return (
    <>
      <PageHeader label="Dashboard" url={canManage ? '/employees/new' : undefined} buttonLabel="Add employee" />

      {canManage && <Summary />}

      <Card title="Notifications" icon={Bell}>
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground-1">None yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-card-divider">
            {messages.map((message, index) => (
              <li key={messages.length - index} className="py-2 text-sm text-foreground">{message}</li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
