import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner, type Tone } from '../../components/Feedback'
import { Checkbox, SelectField, TextAreaField, TextField } from '../../components/Fields'
import { FormActions } from '../../components/FormActions'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { manpowerFormHooks, STATUSES, type ManpowerForm, type ManpowerFormStatus } from './api'

const PAGE_SIZE = 10

const statusTones: Record<ManpowerFormStatus, Tone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

export function ManpowerFormsSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<ManpowerForm | null>(null)

  const list = manpowerFormHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = manpowerFormHooks.useCreate()
  const update = manpowerFormHooks.useUpdate()
  const remove = manpowerFormHooks.useRemove()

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
      jobTitle: String(form.get('jobTitle')),
      description: String(form.get('description')).trim() || null,
      // The status select only appears when editing; new forms start as Pending.
      status: (form.get('status') ?? 'Pending') as ManpowerFormStatus,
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

  const columns: Column<ManpowerForm>[] = [
    { header: 'Job title', cell: (f) => f.jobTitle },
    { header: 'Description', cell: (f) => f.description, wrap: true },
    { header: 'Status', cell: (f) => <Badge tone={statusTones[f.status]}>{f.status}</Badge> },
    { header: 'Created', cell: (f) => new Date(f.dateCreated).toLocaleDateString() },
    {
      header: 'Active',
      cell: (f) => <Badge tone={f.isActive ? 'success' : 'neutral'}>{f.isActive ? 'Yes' : 'No'}</Badge>,
    },
    {
      header: 'Actions',
      cell: (f) => (
        <RowActions
          isActive={f.isActive}
          onEdit={() => { resetErrors(); setEditing(f) }}
          onDeactivate={() => { resetErrors(); remove.mutate(f.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: f.id, input: { ...f, isActive: true } }) }}
        />
      ),
    },
  ]

  const error = create.error ?? update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Manpower forms"
      actions={
        <Checkbox label="Show inactive" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
      }
    >
      {/* The key resets the inputs when switching between adding and editing. */}
      <form key={editing?.id ?? 'new'} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={submit}>
        <TextField label="Job title" name="jobTitle" maxLength={150} required defaultValue={editing?.jobTitle} />
        <div className="lg:col-span-2">
          <TextAreaField label="Description" name="description" maxLength={2000}
            defaultValue={editing?.description ?? ''} />
        </div>
        {editing && (
          <SelectField label="Status" name="status" defaultValue={editing.status}>
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </SelectField>
        )}
        <FormActions
          submitLabel={editing ? 'Save' : 'Add form'}
          busy={create.isPending || update.isPending}
          onCancel={editing ? cancel : undefined}
        />
      </form>

      {error && <Alert>{errorMessage(error)}</Alert>}

      {list.isPending ? (
        <Spinner label="Loading…" />
      ) : (
        <DataTable columns={columns} rows={list.data?.items ?? []} rowKey={(f) => f.id}
          emptyText="No manpower forms yet." />
      )}

      <Pagination label="Manpower form pages" page={page} totalPages={totalPages}
        totalCount={list.data?.totalCount ?? 0} onChange={setPage} />
    </Card>
  )
}
