import { useQuery } from '@tanstack/react-query'
import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import type { InputField } from '../../components/FormBuilder'
import { departmentHooks } from '../departments/api'
import { positionHooks } from '../positions/api'
import { rolesApi } from '../roles/api'
import { employeeHooks, type Employee, type EmployeeInput } from './api'

/** The active records, plus the current one if it has since been deactivated. */
function choices(items: { id: string; name: string }[], currentId?: string, currentName?: string) {
  const options = items.map(({ id, name }) => ({ value: id, label: name }))
  if (currentId && !options.some((o) => o.value === currentId)) {
    options.unshift({ value: currentId, label: `${currentName} (inactive)` })
  }
  return options
}

type EmployeeField = Exclude<keyof EmployeeInput, 'isActive' | 'account'>
type FieldName = EmployeeField | 'accountPassword' | 'accountRole'

export function EmployeeCreateView({ isAdmin }: { isAdmin: boolean }) {
  const departments = departmentHooks.usePage({ page: 1, rowsPerPage: 100 })
  const positions = positionHooks.usePage({ page: 1, rowsPerPage: 100 })
  // Only an admin may list roles, and only an admin can create accounts.
  const roles = useQuery({
    queryKey: ['roles', 'choices'],
    queryFn: () => rolesApi.getPage({ page: 1, rowsPerPage: 100 }),
    enabled: isAdmin,
  })

  // Wait for the choices, or the current ones can't be preselected.
  if (departments.isPending || positions.isPending || (isAdmin && roles.isPending)) {
    return <Spinner label="Loading…" />
  }

  const fields = (existing?: Employee): InputField<FieldName>[] => {
    const text = (name: EmployeeField, label: string, maxLength: number): InputField<FieldName> => ({
      name,
      label,
      maxLength,
      required: true,
      value: existing?.[name] ?? '',
    })

    const employee: InputField<FieldName>[] = [
      text('employeeNumber', 'Employee no.', 20),
      { ...text('email', 'Email', 256), type: 'email', minLength: 6 },
      { ...text('firstName', 'First name', 100), minLength: 2 },
      { ...text('lastName', 'Last name', 100), minLength: 2 },
      { ...text('phoneNumber', 'Phone number', 30), type: 'tel', minDigits: 7 },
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

    // Accounts for existing employees are created from the Employees list.
    if (existing || !isAdmin) return employee

    return [
      ...employee,
      {
        name: 'accountRole',
        label: 'Account role (optional)',
        type: 'select',
        options: (roles.data?.items ?? []).map((role) => ({ value: role.id, label: role.name })),
        value: '',
      },
      { name: 'accountPassword', label: 'Account password (optional)', type: 'password', value: '' },
    ]
  }

  return (
    <CreateView
      noun="employee"
      backTo="/employees"
      hooks={employeeHooks}
      fields={fields}
      toInput={({ accountPassword, accountRole, ...values }, existing) => ({
        ...values,
        isActive: existing?.isActive ?? true,
        ...((accountPassword || accountRole)
          ? { account: { password: accountPassword, roleId: accountRole || null } }
          : {}),
      })}
    />
  )
}
