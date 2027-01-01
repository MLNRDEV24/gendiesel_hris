import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface Onboarding {
  id: string
  documentTitle: string
  isRequired: boolean
  isActive: boolean
  dateCreated: string
  dateUpdated: string | null
}

export interface OnboardingInput {
  documentTitle: string
  isRequired: boolean
  isActive: boolean
}

export const onboardingsApi = createCrudApi<Onboarding, OnboardingInput>('/onboardings')

export const onboardingHooks = createCrudHooks('onboardings', onboardingsApi)
