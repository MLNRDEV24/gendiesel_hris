import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../helpers/errorMessage'
import { departmentHooks, type Department } from './api'

const PAGE_SIZE = 10

export function DepartmentsSection({ canManage }: { canManage: boolean }) {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)

  const list = departmentHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = departmentHooks.useCreate()
  const update = departmentHooks.useUpdate()
  const remove = departmentHooks.useRemove()

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages)

  const resetErrors = () => {
    create.reset()
    update.reset()
    remove.reset()
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    resetErrors()
    const element = event.currentTarget
    const form = new FormData(element)
    const input = {
      name: String(form.get('name')),
      description: String(form.get('description')).trim() || null,
      isActive: editing?.isActive ?? true,
    }
    const done = {
      onSuccess: () => {
        setEditing(null)
        element.reset()
      },
    }

    if (editing) update.mutate({ id: editing.id, input }, done)
    else create.mutate(input, done)
  }

  const error = create.error ?? update.error ?? remove.error ?? list.error

  return (
    <section className="card">
      <h2>Departments</h2>

      {canManage && (
        // The key resets the inputs when switching between adding and editing.
        <form key={editing?.id ?? 'new'} className="row" onSubmit={submit}>
          <input name="name" placeholder="Name" aria-label="Name" maxLength={100} required
            defaultValue={editing?.name} />
          <input name="description" placeholder="Description" aria-label="Description" maxLength={500}
            defaultValue={editing?.description ?? ''} />
          <button type="submit" disabled={create.isPending || update.isPending}>
            {editing ? 'Save' : 'Add'}
          </button>
          {editing && (
            <button type="button" onClick={() => { setEditing(null); resetErrors() }}>Cancel</button>
          )}
        </form>
      )}

      {error && <p className="error" role="alert">{errorMessage(error)}</p>}

      <label className="row">
        <input type="checkbox" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
        Show inactive
      </label>

      {list.isPending ? (
        <p>Loading…</p>
      ) : list.data?.items.length === 0 ? (
        <p>No departments yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Status</th>
              {canManage && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {list.data?.items.map((department) => (
              <tr key={department.id}>
                <td>{department.name}</td>
                <td>{department.description}</td>
                <td>{department.isActive ? 'Active' : 'Inactive'}</td>
                {canManage && (
                  <td className="row">
                    <button type="button" onClick={() => setEditing(department)}>Edit</button>
                    {department.isActive ? (
                      <button type="button"
                        onClick={() => { resetErrors(); remove.mutate(department.id) }}>
                        Deactivate
                      </button>
                    ) : (
                      <button type="button"
                        onClick={() => {
                          resetErrors()
                          update.mutate({
                            id: department.id,
                            input: { name: department.name, description: department.description, isActive: true },
                          })
                        }}>
                        Restore
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <nav className="row" aria-label="Departments pages">
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {totalPages} ({list.data?.totalCount ?? 0} total)</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </nav>
    </section>
  )
}
