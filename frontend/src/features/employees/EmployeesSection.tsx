import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner } from '../../components/Feedback'
import { ListActions } from '../../components/ListActions'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { employeeHooks, type Employee } from './api'

const PAGE_SIZE = 10

export function EmployeesSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const navigate = useNavigate()

  const list = employeeHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const update = employeeHooks.useUpdate()
  const remove = employeeHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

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

  const error = update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Employees"
      actions={
        <ListActions
          showInactive={showInactive}
          onShowInactive={(value) => { setShowInactive(value); setPage(1) }}
          add={{ label: 'Add employee', to: '/employees/new' }}
        />
      }
    >
      {error && <Alert>{errorMessage(error)}</Alert>}

      {list.isPending ? (
        <Spinner label="Loading…" />
      ) : (
        <DataTable columns={columns} rows={list.data?.items ?? []} rowKey={(e) => e.id}
          emptyText="No employees yet." />
      )}

      <Pagination label="Employees pages" page={page} totalPages={totalPages}
        totalCount={list.data?.totalCount ?? 0} onChange={setPage} />
    </Card>
  )
}
