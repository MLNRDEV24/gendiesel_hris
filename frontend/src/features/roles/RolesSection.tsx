import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { roleHooks, type Role } from './api'

export function RolesSection() {
  const navigate = useNavigate()
  const update = roleHooks.useUpdate()
  const remove = roleHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Role>[] = [
    { header: 'Name', cell: (r) => r.name },
    { header: 'Description', cell: (r) => r.description, wrap: true },
    {
      header: 'Status',
      cell: (r) => <Badge tone={r.isActive ? 'success' : 'neutral'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      header: 'Actions',
      cell: (r) => (
        <RowActions
          isActive={r.isActive}
          locked={r.isBuiltIn}
          onEdit={() => void navigate(`/roles/${r.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(r.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({ id: r.id, input: { name: r.name, description: r.description, isActive: true } })
          }}
        />
      ),
    },
  ]

  return (
    <DataList
      title="Roles"
      hooks={roleHooks}
      columns={columns}
      rowKey={(r) => r.id}
      emptyText="No roles yet."
      add={{ label: 'Add role', to: '/roles/new' }}
      error={update.error ?? remove.error}
    />
  )
}
