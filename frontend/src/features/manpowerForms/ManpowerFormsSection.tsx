import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge, type Tone } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { manpowerFormHooks, type ManpowerForm, type ManpowerFormStatus } from './api'

const statusTones: Record<ManpowerFormStatus, Tone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function ManpowerFormsSection({ isHr }: { isHr: boolean }) {
  const navigate = useNavigate()
  const update = manpowerFormHooks.useUpdate()
  const remove = manpowerFormHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<ManpowerForm>[] = [
    { header: 'Job title', cell: (f) => f.jobTitle },
    { header: 'Description', cell: (f) => f.description, wrap: true },
    ...(isHr
      ? [{
          header: 'Annual salary budget',
          cell: (f: ManpowerForm) => (f.annualSalaryBudget === null ? '' : pesos.format(f.annualSalaryBudget)),
        }]
      : []),
    { header: 'Status', cell: (f) => <Badge tone={statusTones[f.status]}>{f.status}</Badge> },
    { header: 'Created', cell: (f) => new Date(f.dateCreated).toLocaleDateString() },
    {
      header: 'Active',
      cell: (f) => <Badge tone={f.isActive ? 'success' : 'neutral'}>{f.isActive ? 'Yes' : 'No'}</Badge>,
    },
    {
      header: 'Actions',
      cell: (f) => (
        <RowActions
          isActive={f.isActive}
          onEdit={() => void navigate(`/manpower-forms/${f.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(f.id) }}
          onRestore={() => { resetErrors(); update.mutate({ id: f.id, input: { ...f, isActive: true } }) }}
        />
      ),
    },
  ]

  return (
    <DataList
      title="Manpower forms"
      hooks={manpowerFormHooks}
      columns={columns}
      rowKey={(f) => f.id}
      emptyText="No manpower forms yet."
      add={{ label: 'Add form', to: '/manpower-forms/new' }}
      error={update.error ?? remove.error}
    />
  )
}
