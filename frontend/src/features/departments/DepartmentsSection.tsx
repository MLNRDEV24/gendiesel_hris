import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner } from '../../components/Feedback'
import { Checkbox, TextField } from '../../components/Fields'
import { FormActions } from '../../components/FormActions'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { departmentHooks, type Department } from './api'

const PAGE_SIZE = 10

export function DepartmentsSection({ canManage }: { canManage: boolean }) {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)

  const list = departmentHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = departmentHooks.useCreate()
  const update = departmentHooks.useUpdate()
  const remove = departmentHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    create.reset()
    update.reset()
    remove.reset()
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    resetErrors()
    const element = event.currentTarget
    const form = new FormData(element)
    const input = {
      name: String(form.get('name')),
      description: String(form.get('description')).trim() || null,
      isActive: editing?.isActive ?? true,
    }
    const done = {
      onSuccess: () => {
        setEditing(null)
        element.reset()
      },
    }

    if (editing) update.mutate({ id: editing.id, input }, done)
    else create.mutate(input, done)
  }

  const cancel = () => {
    setEditing(null)
    resetErrors()
  }

  const columns: Column<Department>[] = [
    { header: 'Name', cell: (d) => d.name },
    { header: 'Description', cell: (d) => d.description, wrap: true },
    {
      header: 'Status',
      cell: (d) => <Badge tone={d.isActive ? 'success' : 'neutral'}>{d.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      cell: (d) => (
        <RowActions
          isActive={d.isActive}
          onEdit={() => { resetErrors(); setEditing(d) }}
          onDeactivate={() => { resetErrors(); remove.mutate(d.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({ id: d.id, input: { name: d.name, description: d.description, isActive: true } })
          }}
        />
      ),
    })
  }

  const error = create.error ?? update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Departments"
      actions={
        <Checkbox label="Show inactive" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
      }
    >
      {canManage && (
        // The key resets the inputs when switching between adding and editing.
        <form key={editing?.id ?? 'new'} className="grid items-end gap-3 sm:grid-cols-[1fr_2fr_auto]"
          onSubmit={submit}>
          <TextField label="Name" name="name" maxLength={100} required defaultValue={editing?.name} />
          <TextField label="Description" name="description" maxLength={500}
            defaultValue={editing?.description ?? ''} />
          <FormActions
            submitLabel={editing ? 'Save' : 'Add department'}
            busy={create.isPending || update.isPending}
            onCancel={editing ? cancel : undefined}
          />
        </form>
      )}

      {error && <Alert>{errorMessage(error)}</Alert>}

      {list.isPending ? (
        <Spinner label="Loading…" />
      ) : (
        <DataTable columns={columns} rows={list.data?.items ?? []} rowKey={(d) => d.id}
          emptyText="No departments yet." />
      )}

      <Pagination label="Departments pages" page={page} totalPages={totalPages}
        totalCount={list.data?.totalCount ?? 0} onChange={setPage} />
    </Card>
  )
}
