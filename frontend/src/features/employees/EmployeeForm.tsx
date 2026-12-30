import type { FormEvent } from 'react'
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
  if (departments.isPending) return <p>Loading departments…</p>

  return (
    <form className="fields" onSubmit={submit}>
      {textFields.map((field) => (
        <label key={field.name}>
          {field.label}
          <input name={field.name} type={field.type} maxLength={field.maxLength} required
            defaultValue={editing?.[field.name]} />
        </label>
      ))}
      <label>
        Hire date
        <input name="hireDate" type="date" required defaultValue={editing?.hireDate} />
      </label>
      <label>
        Department
        <select name="departmentId" required defaultValue={editing?.departmentId ?? ''}>
          <option value="" disabled>Choose…</option>
          {missing && <option value={editing.departmentId}>{editing.departmentName} (inactive)</option>}
          {options.map((department) => (
            <option key={department.id} value={department.id}>{department.name}</option>
          ))}
        </select>
      </label>
      <div className="row">
        <button type="submit" disabled={busy}>{editing ? 'Save' : 'Add employee'}</button>
        {editing && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
