import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import type { InputField } from '../../components/FormBuilder'
import { choices } from '../../helpers/choices'
import { employeeHooks } from '../employees/api'
import { leaveTypeHooks } from '../leaveTypes/api'
import { leaveBalanceHooks, type LeaveBalance } from './api'

type FieldName = 'employeeId' | 'leaveTypeId' | 'availableBalance'

export function LeaveBalanceCreateView() {
  const employees = employeeHooks.useAll()
  const leaveTypes = leaveTypeHooks.useAll()

  // Wait for the choices, or the current ones can't be preselected.
  if (employees.isPending || leaveTypes.isPending) return <Spinner label="Loading…" />

  const fields = (existing?: LeaveBalance): InputField<FieldName>[] => [
    {
      name: 'employeeId',
      label: 'Employee',
      type: 'select',
      required: true,
      value: existing?.employeeId ?? '',
      options: choices(
        (employees.data ?? []).map((e) => ({ id: e.id, name: `${e.firstName} ${e.lastName} (${e.employeeNumber})` })),
        existing?.employeeId,
        existing?.employeeName,
      ),
    },
    {
      name: 'leaveTypeId',
      label: 'Leave type',
      type: 'select',
      required: true,
      value: existing?.leaveTypeId ?? '',
      options: choices(
        (leaveTypes.data ?? []).map((t) => ({ id: t.id, name: t.title })),
        existing?.leaveTypeId,
        existing?.leaveTypeTitle,
      ),
    },
    {
      name: 'availableBalance',
      label: 'Available days',
      type: 'number',
      required: true,
      value: existing?.availableBalance.toString() ?? '',
    },
  ]

  return (
    <CreateView
      noun="leave balance"
      backTo="/leave-balances"
      listTitle="Leave balances"
      hooks={leaveBalanceHooks}
      fields={fields}
      toInput={(values, existing) => ({
        employeeId: values.employeeId,
        leaveTypeId: values.leaveTypeId,
        availableBalance: Number(values.availableBalance),
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
