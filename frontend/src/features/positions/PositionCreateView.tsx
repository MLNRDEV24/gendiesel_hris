import { CreateView } from '../../components/CreateView'
import { Spinner } from '../../components/Feedback'
import { departmentHooks } from '../departments/api'
import { positionHooks, type Position } from './api'

export function PositionCreateView() {
  const departments = departmentHooks.useAll()

  // Wait for the choices, or the current one can't be preselected.
  if (departments.isPending) return <Spinner label="Loading…" />

  const fields = (existing?: Position) => {
    const options = (departments.data ?? []).map(({ id, name }) => ({ value: id, label: name }))
    // The current department stays selectable even if it has since been deactivated.
    if (existing?.departmentId && !options.some((o) => o.value === existing.departmentId)) {
      options.unshift({ value: existing.departmentId, label: `${existing.departmentName} (inactive)` })
    }

    return [
      { name: 'name' as const, value: existing?.name ?? '', label: 'Name', required: true, maxLength: 100 },
      {
        name: 'departmentId' as const,
        value: existing?.departmentId ?? '',
        label: 'Department',
        type: 'select' as const,
        required: true,
        options,
      },
      {
        name: 'description' as const,
        value: existing?.description ?? '',
        label: 'Description',
        type: 'textarea' as const,
        maxLength: 500,
      },
    ]
  }

  return (
    <CreateView
      noun="position"
      backTo="/positions"
      listTitle="Positions"
      hooks={positionHooks}
      fields={fields}
      toInput={(values, existing) => ({
        name: values.name,
        description: values.description || null,
        departmentId: values.departmentId,
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
