import { useState } from 'react'
import { errorMessage } from '../../helpers/errorMessage'
import { employeeHooks, type Employee, type EmployeeInput } from './api'
import { EmployeeForm } from './EmployeeForm'

const PAGE_SIZE = 10

export function EmployeesSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)

  const list = employeeHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = employeeHooks.useCreate()
  const update = employeeHooks.useUpdate()
  const remove = employeeHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    create.reset()
    update.reset()
    remove.reset()
  }

  const submit = (input: EmployeeInput, form: HTMLFormElement) => {
    resetErrors()
    const done = {
      onSuccess: () => {
        setEditing(null)
        form.reset()
      },
    }

    if (editing) update.mutate({ id: editing.id, input }, done)
    else create.mutate(input, done)
  }

  const error = create.error ?? update.error ?? remove.error ?? list.error

  return (
    <section className="card">
      <h2>Employees</h2>

      {/* The key resets the inputs when switching between adding and editing. */}
      <EmployeeForm
        key={editing?.id ?? 'new'}
        editing={editing}
        busy={create.isPending || update.isPending}
        onSubmit={submit}
        onCancel={() => { setEditing(null); resetErrors() }}
      />

      {error && <p className="error" role="alert">{errorMessage(error)}</p>}

      <label className="row">
        <input type="checkbox" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
        Show inactive
      </label>

      {list.isPending ? (
        <p>Loading…</p>
      ) : list.data?.items.length === 0 ? (
        <p>No employees yet.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Name</th>
                <th>Department</th>
                <th>Position</th>
                <th>Hired</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((employee) => (
                <tr key={employee.id}>
                  <td>{employee.employeeNumber}</td>
                  <td>{employee.lastName}, {employee.firstName}</td>
                  <td>{employee.departmentName}</td>
                  <td>{employee.position}</td>
                  <td>{employee.hireDate}</td>
                  <td>{employee.isActive ? 'Active' : 'Inactive'}</td>
                  <td className="row">
                    <button type="button" onClick={() => { resetErrors(); setEditing(employee) }}>Edit</button>
                    {employee.isActive ? (
                      <button type="button"
                        onClick={() => { resetErrors(); remove.mutate(employee.id) }}>
                        Deactivate
                      </button>
                    ) : (
                      <button type="button"
                        onClick={() => {
                          resetErrors()
                          update.mutate({ id: employee.id, input: { ...employee, isActive: true } })
                        }}>
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav className="row" aria-label="Employees pages">
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {totalPages} ({list.data?.totalCount ?? 0} total)</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </nav>
    </section>
  )
}
