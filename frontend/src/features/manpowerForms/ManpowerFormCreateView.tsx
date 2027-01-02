import { CreateView } from '../../components/CreateView'
import type { InputField } from '../../components/FormBuilder'
import { manpowerFormHooks, STATUSES, type ManpowerForm, type ManpowerFormStatus } from './api'

type FieldName = 'jobTitle' | 'description' | 'annualSalaryBudget' | 'status'

function fields(isHr: boolean, existing?: ManpowerForm) {
  const inputs: InputField<FieldName>[] = [
    { name: 'jobTitle', label: 'Job title', value: existing?.jobTitle ?? '', required: true, maxLength: 150 },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      value: existing?.description ?? '',
      maxLength: 2000,
    },
  ]

  if (isHr) {
    inputs.push({
      name: 'annualSalaryBudget',
      label: 'Annual salary budget (PHP)',
      type: 'number',
      value: existing?.annualSalaryBudget?.toString() ?? '',
    })
  }

  // New forms always start as Pending, so the status is only offered when editing.
  if (existing) {
    inputs.push({
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      value: existing.status,
      options: STATUSES.map((status) => ({ value: status, label: status })),
    })
  }

  return inputs
}

export function ManpowerFormCreateView({ isHr }: { isHr: boolean }) {
  return (
    <CreateView
      noun="manpower form"
      backTo="/manpower-forms"
      listTitle="Manpower forms"
      hooks={manpowerFormHooks}
      fields={(existing) => fields(isHr, existing)}
      toInput={(values, existing) => ({
        jobTitle: values.jobTitle,
        description: values.description || null,
        annualSalaryBudget: values.annualSalaryBudget ? Number(values.annualSalaryBudget) : null,
        status: existing ? (values.status as ManpowerFormStatus) : 'Pending',
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
