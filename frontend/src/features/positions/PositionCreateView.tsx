import { CreateView } from '../../components/CreateView'
import { positionHooks, type Position } from './api'

const fields = (existing?: Position) => [
  { name: 'name' as const, value: existing?.name ?? '', label: 'Name', required: true, maxLength: 100 },
  {
    name: 'description' as const,
    value: existing?.description ?? '',
    label: 'Description',
    type: 'textarea' as const,
    maxLength: 500,
  },
]

export function PositionCreateView() {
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
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
