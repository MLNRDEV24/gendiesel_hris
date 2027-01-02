import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { leaveBalanceHooks, type LeaveBalance } from './api'

export function LeaveBalancesSection({ canManage }: { canManage: boolean }) {
  const navigate = useNavigate()
  const update = leaveBalanceHooks.useUpdate()
  const remove = leaveBalanceHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<LeaveBalance>[] = [
    { header: 'Employee', cell: (b) => b.employeeName },
    { header: 'Leave type', cell: (b) => b.leaveTypeTitle },
    { header: 'Available days', cell: (b) => b.availableBalance },
    {
      header: 'Active',
      cell: (b) => <Badge tone={b.isActive ? 'success' : 'neutral'}>{b.isActive ? 'Yes' : 'No'}</Badge>,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      cell: (b) => (
        <RowActions
          isActive={b.isActive}
          onEdit={() => void navigate(`/leave-balances/${b.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(b.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: b.id, input: { ...b, isActive: true } }) }}
        />
      ),
    })
  }

  return (
    <DataList
      title="Leave balances"
      hooks={leaveBalanceHooks}
      columns={columns}
      rowKey={(b) => b.id}
      emptyText="No leave balances yet."
      add={canManage ? { label: 'Add balance', to: '/leave-balances/new' } : undefined}
      error={update.error ?? remove.error}
    />
  )
}
