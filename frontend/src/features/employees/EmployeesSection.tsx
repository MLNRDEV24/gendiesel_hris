import { CalendarDays } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { employeeHooks, type Employee } from './api'

/** 2026-01-15 becomes "15 Jan 2026". UTC keeps the day from shifting with the browser's time zone. */
const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })

export function EmployeesSection({ isAdmin }: { isAdmin: boolean }) {
  const navigate = useNavigate()
  const update = employeeHooks.useUpdate()
  const remove = employeeHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Employee>[] = [
    { header: 'No.', cell: (e) => e.employeeNumber },
    { header: 'Name', cell: (e) => `${e.lastName}, ${e.firstName}`, wrap: true },
    { header: 'Phone', cell: (e) => e.phoneNumber },
    { header: 'Department', cell: (e) => e.departmentName, wrap: true },
    { header: 'Position', cell: (e) => e.positionName, wrap: true },
    { header: 'Manager', cell: (e) => e.managerName, wrap: true },
    {
      header: 'Hired',
      cell: (e) => (
        <Badge tone="neutral">
          <CalendarDays className="me-1 size-3.5" aria-hidden />
          {formatDate(e.hireDate)}
        </Badge>
      ),
    },
    {
      header: 'With account',
      cell: (e) => <Badge tone={e.withAccount ? 'success' : 'neutral'}>{e.withAccount ? 'True' : 'False'}</Badge>,
    },
    {
      header: 'Account',
      cell: (e) => e.userId
        ? <Badge tone="success">Linked</Badge>
        : isAdmin && e.isActive
          ? <Link to={`/employees/${e.id}/account`} className="text-primary hover:underline">Create</Link>
          : <Badge tone="neutral">None</Badge>,
    },
    {
      header: 'Status',
      cell: (e) => <Badge tone={e.isActive ? 'success' : 'neutral'}>{e.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      header: 'Actions',
      cell: (e) => (
        <RowActions
          isActive={e.isActive}
          onEdit={() => void navigate(`/employees/${e.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(e.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: e.id, input: { ...e, isActive: true } }) }}
        />
      ),
    },
  ]

  return (
    <DataList
      title="Employees"
      hooks={employeeHooks}
      columns={columns}
      rowKey={(e) => e.id}
      emptyText="No employees yet."
      add={{ label: 'Add employee', to: '/employees/new' }}
      error={update.error ?? remove.error}
    />
  )
}
