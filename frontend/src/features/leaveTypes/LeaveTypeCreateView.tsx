import { CreateView } from '../../components/CreateView'
import { leaveTypeHooks, type LeaveType } from './api'

const fields = (existing?: LeaveType) => [
  { name: 'title' as const, value: existing?.title ?? '', label: 'Title', required: true, maxLength: 100 },
  {
    name: 'isPaid' as const,
    value: existing ? String(existing.isPaid) : '',
    label: 'Pay',
    type: 'select' as const,
    required: true,
    options: [
      { value: 'true', label: 'Paid' },
      { value: 'false', label: 'Unpaid' },
    ],
  },
]

export function LeaveTypeCreateView() {
  return (
    <CreateView
      noun="leave request type"
      backTo="/leave-types"
      listTitle="Leave request types"
      hooks={leaveTypeHooks}
      fields={fields}
      toInput={(values, existing) => ({
        title: values.title,
        isPaid: values.isPaid === 'true',
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
