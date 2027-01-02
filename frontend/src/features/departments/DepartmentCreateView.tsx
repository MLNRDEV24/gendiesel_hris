import { CreateView } from '../../components/CreateView'
import { departmentHooks, type Department } from './api'

const fields = (existing?: Department) => [
  { name: 'name' as const, value: existing?.name ?? '', label: 'Name', required: true, maxLength: 100 },
  {
    name: 'description' as const,
    value: existing?.description ?? '',
    label: 'Description',
    type: 'textarea' as const,
    maxLength: 500,
  },
]

export function DepartmentCreateView() {
  return (
    <CreateView
      noun="department"
      backTo="/departments"
      listTitle="Departments"
      hooks={departmentHooks}
      fields={fields}
      toInput={(values, existing) => ({
        name: values.name,
        description: values.description || null,
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
