import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { positionHooks, type Position } from './api'

export function PositionsSection({ canManage }: { canManage: boolean }) {
  const navigate = useNavigate()
  const update = positionHooks.useUpdate()
  const remove = positionHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Position>[] = [
    { header: 'Name', cell: (d) => d.name },
    { header: 'Department', cell: (d) => d.departmentName },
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
            update.mutate({
              id: d.id,
              input: { name: d.name, description: d.description, departmentId: d.departmentId, isActive: true },
            })
          }}
        />
      ),
    })
  }

  return (
    <DataList
      title="Positions"
      hooks={positionHooks}
      columns={columns}
      rowKey={(d) => d.id}
      emptyText="No positions yet."
      add={canManage ? { label: 'Add position', to: '/positions/new' } : undefined}
      error={update.error ?? remove.error}
    />
  )
}
