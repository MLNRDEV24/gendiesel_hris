import { useState } from 'react'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner } from '../../components/Feedback'
import { Checkbox } from '../../components/Fields'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { employeeHooks, type Employee, type EmployeeInput } from './api'
import { EmployeeForm } from './EmployeeForm'

const PAGE_SIZE = 10

export function EmployeesSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)

  const list = employeeHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = employeeHooks.useCreate()
  const update = employeeHooks.useUpdate()
  const remove = employeeHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    create.reset()
    update.reset()
    remove.reset()
  }

  const submit = (input: EmployeeInput, form: HTMLFormElement) => {
    resetErrors()
    const done = {
      onSuccess: () => {
        setEditing(null)
        form.reset()
      },
    }

    if (editing) update.mutate({ id: editing.id, input }, done)
    else create.mutate(input, done)
  }

  const columns: Column<Employee>[] = [
    { header: 'No.', cell: (e) => e.employeeNumber },
    { header: 'Name', cell: (e) => `${e.lastName}, ${e.firstName}` },
    { header: 'Department', cell: (e) => e.departmentName },
    { header: 'Position', cell: (e) => e.position },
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
          onEdit={() => { resetErrors(); setEditing(e) }}
          onDeactivate={() => { resetErrors(); remove.mutate(e.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: e.id, input: { ...e, isActive: true } }) }}
        />
      ),
    },
  ]

  const error = create.error ?? update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Employees"
      actions={
        <Checkbox label="Show inactive" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
      }
    >
      {/* The key resets the inputs when switching between adding and editing. */}
      <EmployeeForm
        key={editing?.id ?? 'new'}
        editing={editing}
        busy={create.isPending || update.isPending}
        onSubmit={submit}
        onCancel={() => { setEditing(null); resetErrors() }}
      />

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
