import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface LeaveBalanceInput {
  employeeId: string
  leaveTypeId: string
  /** In days. */
  availableBalance: number
  isActive: boolean
}

export interface LeaveBalance extends LeaveBalanceInput {
  id: string
  employeeName: string
  leaveTypeTitle: string
  dateCreated: string
  dateUpdated: string | null
}

export const leaveBalancesApi = createCrudApi<LeaveBalance, LeaveBalanceInput>('/leave-balances')

export const leaveBalanceHooks = createCrudHooks('leaveBalances', leaveBalancesApi)
