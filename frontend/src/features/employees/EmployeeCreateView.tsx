import { useQuery } from '@tanstack/react-query'
import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import type { InputField } from '../../components/FormBuilder'
import { departmentHooks } from '../departments/api'
import { positionHooks, type Position } from '../positions/api'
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

/**
 * Every position with the department it belongs to, for the form to show the chosen one's. Someone
 * already holding a deactivated position, or one of another department, can still keep it.
 */
function positionChoices(positions: Position[], existing?: Employee) {
  const options = positions.map(({ id, name, departmentId }) => ({ value: id, label: name, parent: departmentId }))
  if (existing) {
    const current = options.find((o) => o.value === existing.positionId)
    if (current?.parent !== existing.departmentId) {
      const note = current ? 'other department' : 'inactive'
      options.unshift({
        value: existing.positionId,
        label: `${existing.positionName} (${note})`,
        parent: existing.departmentId,
      })
    }
  }
  return options
}

type EmployeeField = Exclude<keyof EmployeeInput, 'isActive' | 'account'>
type FieldName = EmployeeField | 'accountPassword' | 'accountRole'

export function EmployeeCreateView({ isAdmin }: { isAdmin: boolean }) {
  const departments = departmentHooks.useAll()
  const positions = positionHooks.useAll()
  const people = employeeHooks.useAll()
  // Only an admin may list roles, and only an admin can create accounts.
  const roles = useQuery({
    queryKey: ['roles', 'choices'],
    queryFn: () => rolesApi.getPage({ page: 1, rowsPerPage: 100 }),
    enabled: isAdmin,
  })

  // Wait for the choices, or the current ones can't be preselected.
  if (departments.isPending || positions.isPending || people.isPending || (isAdmin && roles.isPending)) {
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
        options: choices(departments.data ?? [], existing?.departmentId, existing?.departmentName),
        value: existing?.departmentId ?? '',
      },
      {
        name: 'positionId',
        label: 'Position',
        type: 'select',
        required: true,
        options: positionChoices(positions.data ?? [], existing),
        dependsOn: 'departmentId',
        placeholder: 'Choose a department first',
        value: existing?.positionId ?? '',
      },
      {
        name: 'managerId',
        label: 'Manager (optional)',
        type: 'select',
        options: choices(
          (people.data ?? [])
            .filter((person) => person.id !== existing?.id)
            .map((person) => ({ id: person.id, name: `${person.firstName} ${person.lastName} (${person.employeeNumber})` })),
          existing?.managerId ?? undefined,
          existing?.managerName ?? undefined,
        ),
        value: existing?.managerId ?? '',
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
      listTitle="Employees"
      hooks={employeeHooks}
      fields={fields}
      toInput={({ accountPassword, accountRole, ...values }, existing) => ({
        ...values,
        managerId: values.managerId || null,
        isActive: existing?.isActive ?? true,
        ...((accountPassword || accountRole)
          ? { account: { password: accountPassword, roleId: accountRole || null } }
          : {}),
      })}
    />
  )
}
