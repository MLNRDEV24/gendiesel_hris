import type { FormEvent } from 'react'
import { Spinner } from '../../components/Feedback'
import { SelectField, TextField } from '../../components/Fields'
import { FormActions } from '../../components/FormActions'
import { departmentHooks } from '../departments/api'
import type { Employee, EmployeeInput } from './api'

const textFields = [
  { name: 'employeeNumber', label: 'Employee no.', type: 'text', maxLength: 20 },
  { name: 'firstName', label: 'First name', type: 'text', maxLength: 100 },
  { name: 'lastName', label: 'Last name', type: 'text', maxLength: 100 },
  { name: 'email', label: 'Email', type: 'email', maxLength: 256 },
  { name: 'position', label: 'Position', type: 'text', maxLength: 100 },
] as const

interface Props {
  editing: Employee | null
  busy: boolean
  onSubmit: (input: EmployeeInput, form: HTMLFormElement) => void
  onCancel: () => void
}

export function EmployeeForm({ editing, busy, onSubmit, onCancel }: Props) {
  const departments = departmentHooks.usePage({ page: 1, pageSize: 100 })
  const options = departments.data?.items ?? []
  // An inactive department isn't listed, but must stay selectable for someone already in it.
  const missing = editing && !options.some((d) => d.id === editing.departmentId)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const element = event.currentTarget
    const form = new FormData(element)
    const value = (name: string) => String(form.get(name)).trim()

    onSubmit(
      {
        employeeNumber: value('employeeNumber'),
        firstName: value('firstName'),
        lastName: value('lastName'),
        email: value('email'),
        position: value('position'),
        hireDate: value('hireDate'),
        departmentId: value('departmentId'),
        isActive: editing?.isActive ?? true,
      },
      element,
    )
  }

  // Wait for the options, or the current department can't be preselected.
  if (departments.isPending) return <Spinner label="Loading departments…" />

  return (
    <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={submit}>
      {textFields.map((field) => (
        <TextField key={field.name} label={field.label} name={field.name} type={field.type}
          maxLength={field.maxLength} required defaultValue={editing?.[field.name]} />
      ))}
      <TextField label="Hire date" name="hireDate" type="date" required defaultValue={editing?.hireDate} />
      <SelectField label="Department" name="departmentId" required defaultValue={editing?.departmentId ?? ''}>
        <option value="" disabled>Choose…</option>
        {missing && <option value={editing.departmentId}>{editing.departmentName} (inactive)</option>}
        {options.map((department) => (
          <option key={department.id} value={department.id}>{department.name}</option>
        ))}
      </SelectField>
      <FormActions submitLabel={editing ? 'Save' : 'Add employee'} busy={busy}
        onCancel={editing ? onCancel : undefined} />
    </form>
  )
}
