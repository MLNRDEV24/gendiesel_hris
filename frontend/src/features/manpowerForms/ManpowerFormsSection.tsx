import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../helpers/errorMessage'
import { manpowerFormHooks, STATUSES, type ManpowerForm, type ManpowerFormStatus } from './api'

const PAGE_SIZE = 10

export function ManpowerFormsSection() {
  const [page, setPage] = useState(1)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState<ManpowerForm | null>(null)

  const list = manpowerFormHooks.usePage({ page, pageSize: PAGE_SIZE, includeInactive: showInactive })
  const create = manpowerFormHooks.useCreate()
  const update = manpowerFormHooks.useUpdate()
  const remove = manpowerFormHooks.useRemove()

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
      jobTitle: String(form.get('jobTitle')),
      description: String(form.get('description')).trim() || null,
      // The status select only appears when editing; new forms start as Pending.
      status: (form.get('status') ?? 'Pending') as ManpowerFormStatus,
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
      <h2>Manpower forms</h2>

      {/* The key resets the inputs when switching between adding and editing. */}
      <form key={editing?.id ?? 'new'} className="fields" onSubmit={submit}>
        <label>
          Job title
          <input name="jobTitle" maxLength={150} required defaultValue={editing?.jobTitle} />
        </label>
        <label>
          Description
          <textarea name="description" maxLength={2000} rows={2}
            defaultValue={editing?.description ?? ''} />
        </label>
        {editing && (
          <label>
            Status
            <select name="status" defaultValue={editing.status}>
              {STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        )}
        <div className="row">
          <button type="submit" disabled={create.isPending || update.isPending}>
            {editing ? 'Save' : 'Add form'}
          </button>
          {editing && (
            <button type="button" onClick={() => { setEditing(null); resetErrors() }}>Cancel</button>
          )}
        </div>
      </form>

      {error && <p className="error" role="alert">{errorMessage(error)}</p>}

      <label className="row">
        <input type="checkbox" checked={showInactive}
          onChange={(event) => { setShowInactive(event.target.checked); setPage(1) }} />
        Show inactive
      </label>

      {list.isPending ? (
        <p>Loading…</p>
      ) : list.data?.items.length === 0 ? (
        <p>No manpower forms yet.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Job title</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.jobTitle}</td>
                  <td>{item.description}</td>
                  <td>{item.status}</td>
                  <td>{new Date(item.dateCreated).toLocaleDateString()}</td>
                  <td>{item.isActive ? 'Yes' : 'No'}</td>
                  <td className="row">
                    <button type="button" onClick={() => { resetErrors(); setEditing(item) }}>Edit</button>
                    {item.isActive ? (
                      <button type="button" onClick={() => { resetErrors(); remove.mutate(item.id) }}>
                        Deactivate
                      </button>
                    ) : (
                      <button type="button"
                        onClick={() => {
                          resetErrors()
                          update.mutate({ id: item.id, input: { ...item, isActive: true } })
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

      <nav className="row" aria-label="Manpower form pages">
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {totalPages} ({list.data?.totalCount ?? 0} total)</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </nav>
    </section>
  )
}
