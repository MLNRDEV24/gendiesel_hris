import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import type { InputField } from '../../components/FormBuilder'
import { departmentHooks } from '../departments/api'
import { positionHooks } from '../positions/api'
import { employeeHooks, type Employee, type EmployeeInput } from './api'

/** The active records, plus the current one if it has since been deactivated. */
function choices(items: { id: string; name: string }[], currentId?: string, currentName?: string) {
  const options = items.map(({ id, name }) => ({ value: id, label: name }))
  if (currentId && !options.some((o) => o.value === currentId)) {
    options.unshift({ value: currentId, label: `${currentName} (inactive)` })
  }
  return options
}

type FieldName = Exclude<keyof EmployeeInput, 'isActive'>

export function EmployeeCreateView() {
  const departments = departmentHooks.usePage({ page: 1, rowsPerPage: 100 })

  const positions = positionHooks.usePage({ page: 1, rowsPerPage: 100 })

  // Wait for the choices, or the current ones can't be preselected.
  if (departments.isPending || positions.isPending) return <Spinner label="Loading…" />

  const fields = (existing?: Employee): InputField<FieldName>[] => {
    const text = (name: FieldName, label: string, maxLength: number): InputField<FieldName> => ({
      name,
      label,
      maxLength,
      required: true,
      value: existing?.[name] ?? '',
    })

    return [
      text('employeeNumber', 'Employee no.', 20),
      { ...text('email', 'Email', 256), type: 'email' },
      text('firstName', 'First name', 100),
      text('lastName', 'Last name', 100),
      { name: 'hireDate', label: 'Hire date', type: 'date', required: true, value: existing?.hireDate ?? '' },
      {
        name: 'departmentId',
        label: 'Department',
        type: 'select',
        required: true,
        options: choices(departments.data?.items ?? [], existing?.departmentId, existing?.departmentName),
        value: existing?.departmentId ?? '',
      },
      {
        name: 'positionId',
        label: 'Position',
        type: 'select',
        required: true,
        options: choices(positions.data?.items ?? [], existing?.positionId, existing?.positionName),
        value: existing?.positionId ?? '',
      },
    ]
  }

  return (
    <CreateView
      noun="employee"
      backTo="/employees"
      hooks={employeeHooks}
      fields={fields}
      toInput={(values, existing) => ({ ...values, isActive: existing?.isActive ?? true })}
    />
  )
}
