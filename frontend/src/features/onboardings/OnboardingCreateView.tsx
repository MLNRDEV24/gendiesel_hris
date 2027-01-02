import { CreateView } from '../../components/CreateView'
import { onboardingHooks, type Onboarding } from './api'

const fields = (existing?: Onboarding) => [
  {
    name: 'documentTitle' as const,
    value: existing?.documentTitle ?? '',
    label: 'Document title',
    required: true,
    maxLength: 100,
  },
  {
    name: 'isRequired' as const,
    value: existing ? String(existing.isRequired) : '',
    label: 'Requirement',
    type: 'select' as const,
    required: true,
    options: [
      { value: 'true', label: 'Required' },
      { value: 'false', label: 'Optional' },
    ],
  },
]

export function OnboardingCreateView() {
  return (
    <CreateView
      noun="onboarding document"
      backTo="/onboarding"
      listTitle="Onboarding documents"
      hooks={onboardingHooks}
      fields={fields}
      toInput={(values, existing) => ({
        documentTitle: values.documentTitle,
        isRequired: values.isRequired === 'true',
        isActive: existing?.isActive ?? true,
      })}
    />
  )
}
