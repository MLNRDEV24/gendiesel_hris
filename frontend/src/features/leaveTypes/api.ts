import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface LeaveType {
  id: string
  title: string
  isPaid: boolean
  isActive: boolean
  dateCreated: string
  dateUpdated: string | null
}

export interface LeaveTypeInput {
  title: string
  isPaid: boolean
  isActive: boolean
}

export const leaveTypesApi = createCrudApi<LeaveType, LeaveTypeInput>('/leave-types')

export const leaveTypeHooks = createCrudHooks('leaveTypes', leaveTypesApi)
