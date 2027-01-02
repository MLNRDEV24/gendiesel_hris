import { CreateView } from '../../components/CreateView'
import { roleHooks, type Role } from './api'

const fields = (existing?: Role) => [
  { name: 'name' as const, value: existing?.name ?? '', label: 'Name', required: true, maxLength: 50 },
  {
    name: 'description' as const,
    value: existing?.description ?? '',
    label: 'Description',
    type: 'textarea' as const,
    maxLength: 500,
  },
]

export function RoleCreateView() {
  return (
    <CreateView
      noun="role"
      backTo="/roles"
      listTitle="Roles"
      hooks={roleHooks}
      fields={fields}
      toInput={(values, existing) => ({
        name: values.name,
        description: values.description || null,
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
