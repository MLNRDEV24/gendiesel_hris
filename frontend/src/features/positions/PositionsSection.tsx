import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Card } from '../../components/Card'
import { DataTable, type Column } from '../../components/DataTable'
import { Alert, Badge, Spinner } from '../../components/Feedback'
import { ListActions } from '../../components/ListActions'
import { Pagination } from '../../components/Pagination'
import { RowActions } from '../../components/RowActions'
import { errorMessage } from '../../helpers/errorMessage'
import { positionHooks, type Position } from './api'

const PAGE_SIZE = 10

export function PositionsSection({ canManage }: { canManage: boolean }) {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const navigate = useNavigate()

  const list = positionHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const update = positionHooks.useUpdate()
  const remove = positionHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Position>[] = [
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
          onEdit={() => void navigate(`/positions/${d.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(d.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({ id: d.id, input: { name: d.name, description: d.description, isActive: true } })
          }}
        />
      ),
    })
  }

  const error = update.error ?? remove.error ?? list.error

  return (
    <Card
      title="Positions"
      actions={
        <ListActions
          showInactive={showInactive}
          onShowInactive={(value) => { setShowInactive(value); setPage(1) }}
          add={canManage ? { label: 'Add position', to: '/positions/new' } : undefined}
        />
      }
    >
      {error && <Alert>{errorMessage(error)}</Alert>}

      {list.isPending ? (
        <Spinner label="Loading…" />
      ) : (
        <DataTable columns={columns} rows={list.data?.items ?? []} rowKey={(d) => d.id}
          emptyText="No positions yet." />
      )}

      <Pagination label="Positions pages" page={page} totalPages={totalPages}
        totalCount={list.data?.totalCount ?? 0} onChange={setPage} />
    </Card>
  )
}
