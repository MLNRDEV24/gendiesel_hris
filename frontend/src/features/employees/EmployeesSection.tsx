import { Link, useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { employeeHooks, type Employee } from './api'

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
    { header: 'Department', cell: (e) => e.departmentName, wrap: true },
    { header: 'Position', cell: (e) => e.positionName, wrap: true },
    { header: 'Hired', cell: (e) => e.hireDate },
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
