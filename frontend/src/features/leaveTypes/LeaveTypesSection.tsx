import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { leaveTypeHooks, type LeaveType } from './api'

export function LeaveTypesSection({ canManage }: { canManage: boolean }) {
  const navigate = useNavigate()
  const update = leaveTypeHooks.useUpdate()
  const remove = leaveTypeHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<LeaveType>[] = [
    { header: 'Title', cell: (l) => l.title },
    { header: 'Pay', cell: (l) => (l.isPaid ? 'Paid' : 'Unpaid') },
    {
      header: 'Status',
      cell: (l) => <Badge tone={l.isActive ? 'success' : 'neutral'}>{l.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      cell: (l) => (
        <RowActions
          isActive={l.isActive}
          // Unpaid leave (LWOP) cannot be deleted.
          locked={!l.isPaid && l.isActive}
          onEdit={() => void navigate(`/leave-types/${l.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(l.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({ id: l.id, input: { title: l.title, isPaid: l.isPaid, isActive: true } })
          }}
        />
      ),
    })
  }

  return (
    <DataList
      title="Leave request types"
      hooks={leaveTypeHooks}
      columns={columns}
      rowKey={(l) => l.id}
      emptyText="No leave request types yet."
      add={canManage ? { label: 'Add leave request type', to: '/leave-types/new' } : undefined}
      error={update.error ?? remove.error}
    />
  )
}
