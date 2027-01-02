import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge, type Tone } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { approveForLeave, leaveRequestHooks, type LeaveRequest } from './api'

const tones: Record<string, Tone> = { Pending: 'warning', Approved: 'success', Rejected: 'danger' }

const day = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

interface Props {
  canManage: boolean
  /** The signed-in user's employee record, if any. */
  employeeId: string | null
}

export function LeaveRequestsSection({ canManage, employeeId }: Props) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const update = leaveRequestHooks.useUpdate()
  const remove = leaveRequestHooks.useRemove()
  const approve = useMutation({
    mutationFn: approveForLeave,
    // Approving takes days off the balance too.
    onSuccess: () => Promise.all(['leaveRequests', 'leaveBalances']
      .map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })

  const resetErrors = () => {
    update.reset()
    remove.reset()
    approve.reset()
  }

  const columns: Column<LeaveRequest>[] = [
    { header: 'Employee', cell: (f) => f.employeeName },
    { header: 'Leave type', cell: (f) => f.leaveTypeTitle },
    {
      header: 'Leave dates',
      // A date's own status is only worth showing when it differs from the request's. LWOP is leave without pay.
      cell: (f) => f.dates
        .map((d) => {
          const note = d.isUnpaid ? 'LWOP' : d.status === f.status ? '' : d.status
          return note ? `${day(d.date)} (${note})` : day(d.date)
        })
        .join(', '),
      wrap: true,
    },
    { header: 'Status', cell: (f) => <Badge tone={tones[f.status] ?? 'neutral'}>{f.status}</Badge> },
    { header: 'Date filed', cell: (f) => day(f.dateFiled) },
    { header: 'Notes', cell: (f) => f.notes, wrap: true },
    {
      header: 'Active',
      cell: (f) => <Badge tone={f.isActive ? 'success' : 'neutral'}>{f.isActive ? 'Yes' : 'No'}</Badge>,
    },
    {
      header: 'Actions',
      cell: (f) => {
        const pending = f.status === 'Pending' && f.isActive
        const mayApprove = pending && (canManage || (employeeId !== null && f.managerId === employeeId))
        // Admins and HR change any request; others only their own, while it is pending.
        const mayChange = canManage || (pending && f.employeeId === employeeId)

        // Leave without pay is a record that cannot be deleted.
        const hasLwop = f.dates.some((d) => d.isUnpaid)

        return (
          <div className="flex gap-x-2">
            {mayApprove && (
              <Button size="sm" title="Approve" disabled={approve.isPending}
                onClick={() => { resetErrors(); approve.mutate({ id: f.id, employeeId: f.employeeId }) }}>
                <Check className="size-3.5" aria-hidden />
                <span className="sr-only xl:not-sr-only">Approve</span>
              </Button>
            )}
            {mayChange && (
              <RowActions
                isActive={f.isActive}
                locked={hasLwop}
                onEdit={() => void navigate(`/leave-requests/${f.id}/edit`)}
                onDeactivate={() => { resetErrors(); remove.mutate(f.id) }}
                onRestore={() => { resetErrors(); update.mutate({ id: f.id, input: { ...f, isActive: true } }) }}
              />
            )}
          </div>
        )
      },
    },
  ]

  return (
    <DataList
      title="Leave requests"
      hooks={leaveRequestHooks}
      columns={columns}
      rowKey={(f) => f.id}
      emptyText="No leave requests yet."
      add={canManage || employeeId !== null ? { label: 'File for leave', to: '/leave-requests/new' } : undefined}
      error={approve.error ?? update.error ?? remove.error}
    />
  )
}
