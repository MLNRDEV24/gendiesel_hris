import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner, type Tone } from '../../components/Feedback'
import { ListActions } from '../../components/ListActions'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { manpowerFormHooks, type ManpowerForm, type ManpowerFormStatus } from './api'

const PAGE_SIZE = 10

const statusTones: Record<ManpowerFormStatus, Tone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

export function ManpowerFormsSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const navigate = useNavigate()

  const list = manpowerFormHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const update = manpowerFormHooks.useUpdate()
  const remove = manpowerFormHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    update.reset()
    remove.reset()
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
          onEdit={() => void navigate(`/manpower-forms/${f.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(f.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: f.id, input: { ...f, isActive: true } }) }}
        />
      ),
    },
  ]

  const error = update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Manpower forms"
      actions={
        <ListActions
          showInactive={showInactive}
          onShowInactive={(value) => { setShowInactive(value); setPage(1) }}
          add={{ label: 'Add form', to: '/manpower-forms/new' }}
        />
      }
    >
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
