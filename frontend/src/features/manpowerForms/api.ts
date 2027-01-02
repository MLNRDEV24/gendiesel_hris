import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export const STATUSES = ['Pending', 'Approved', 'Rejected'] as const

export type ManpowerFormStatus = (typeof STATUSES)[number]

export interface ManpowerFormInput {
  jobTitle: string
  description: string | null
  status: ManpowerFormStatus
  isActive: boolean
  /** In pesos. Blank for everyone but HR. */
  annualSalaryBudget: number | null
}

export interface ManpowerForm extends ManpowerFormInput {
  id: string
  dateCreated: string
  dateUpdated: string | null
}

export const manpowerFormsApi = createCrudApi<ManpowerForm, ManpowerFormInput>('/manpower-forms')

export const manpowerFormHooks = createCrudHooks('manpower-forms', manpowerFormsApi)
