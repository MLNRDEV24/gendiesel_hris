import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import type { InputField } from '../../components/FormBuilder'
import { departmentHooks } from '../departments/api'
import { employeeHooks, type Employee, type EmployeeInput } from './api'

type FieldName = Exclude<keyof EmployeeInput, 'isActive'>

export function EmployeeCreateView() {
  const departments = departmentHooks.usePage({ page: 1, pageSize: 100 })

  // Wait for the choices, or the current department can't be preselected.
  if (departments.isPending) return <Spinner label="Loading departments…" />

  const fields = (existing?: Employee): InputField<FieldName>[] => {
    const options = (departments.data?.items ?? []).map((d) => ({ value: d.id, label: d.name }))
    // An inactive department isn't listed, but must stay selectable for someone already in it.
    if (existing && !options.some((o) => o.value === existing.departmentId)) {
      options.unshift({ value: existing.departmentId, label: `${existing.departmentName} (inactive)` })
    }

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
      text('position', 'Position', 100),
      { name: 'hireDate', label: 'Hire date', type: 'date', required: true, value: existing?.hireDate ?? '' },
      {
        name: 'departmentId',
        label: 'Department',
        type: 'select',
        required: true,
        options,
        value: existing?.departmentId ?? '',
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
