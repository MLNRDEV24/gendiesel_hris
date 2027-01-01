import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { departmentHooks, type Department } from './api'

export function DepartmentsSection({ canManage }: { canManage: boolean }) {
  const navigate = useNavigate()
  const update = departmentHooks.useUpdate()
  const remove = departmentHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Department>[] = [
    { header: 'Name', cell: (d) => d.name },
    { header: 'Description', cell: (d) => d.description, wrap: true },
    {
      header: 'Status',
      cell: (d) => <Badge tone={d.isActive ? 'success' : 'neutral'}>{d.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      cell: (d) => (
        <RowActions
          isActive={d.isActive}
          onEdit={() => void navigate(`/departments/${d.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(d.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({ id: d.id, input: { name: d.name, description: d.description, isActive: true } })
          }}
        />
      ),
    })
  }

  return (
    <DataList
      title="Departments"
      hooks={departmentHooks}
      columns={columns}
      rowKey={(d) => d.id}
      emptyText="No departments yet."
      add={canManage ? { label: 'Add department', to: '/departments/new' } : undefined}
      error={update.error ?? remove.error}
    />
  )
}
