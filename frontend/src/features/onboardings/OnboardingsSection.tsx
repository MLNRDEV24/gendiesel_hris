import { useNavigate } from 'react-router'
import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge } from '../../components/Feedback'
import { RowActions } from '../../components/RowActions'
import { onboardingHooks, type Onboarding } from './api'

export function OnboardingsSection({ canManage }: { canManage: boolean }) {
  const navigate = useNavigate()
  const update = onboardingHooks.useUpdate()
  const remove = onboardingHooks.useRemove()

  const resetErrors = () => {
    update.reset()
    remove.reset()
  }

  const columns: Column<Onboarding>[] = [
    { header: 'Document title', cell: (o) => o.documentTitle },
    { header: 'Requirement', cell: (o) => (o.isRequired ? 'Required' : 'Optional') },
    {
      header: 'Status',
      cell: (o) => <Badge tone={o.isActive ? 'success' : 'neutral'}>{o.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
  ]
  if (canManage) {
    columns.push({
      header: 'Actions',
      cell: (o) => (
        <RowActions
          isActive={o.isActive}
          onEdit={() => void navigate(`/onboarding/${o.id}/edit`)}
          onDeactivate={() => { resetErrors(); remove.mutate(o.id) }}
          onRestore={() => {
            resetErrors()
            update.mutate({
              id: o.id,
              input: { documentTitle: o.documentTitle, isRequired: o.isRequired, isActive: true },
            })
          }}
        />
      ),
    })
  }

  return (
    <DataList
      title="Onboarding documents"
      hooks={onboardingHooks}
      columns={columns}
      rowKey={(o) => o.id}
      emptyText="No onboarding documents yet."
      add={canManage ? { label: 'Add onboarding document', to: '/onboarding/new' } : undefined}
      error={update.error ?? remove.error}
    />
  )
}
