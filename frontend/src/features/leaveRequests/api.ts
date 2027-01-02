import { api } from '../../helpers/apiClient'
import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'] as const

export interface LeaveDate {
  /** yyyy-MM-dd */
  date: string
  status: string
  notes: string | null
}

export interface LeaveRequestInput {
  /** Only admins and HR choose; anyone else files for themselves. */
  employeeId: string | null
  leaveTypeId: string
  status: string
  notes: string | null
  isActive: boolean
  dates: LeaveDate[]
}

export interface LeaveRequest extends LeaveRequestInput {
  id: string
  employeeId: string
  employeeName: string
  /** The employee's manager, who may approve. */
  managerId: string | null
  leaveTypeTitle: string
  dateFiled: string
  dateCreated: string
  dateUpdated: string | null
}

export const leaveRequestsApi = createCrudApi<LeaveRequest, LeaveRequestInput>('/leave-request-forms')

export const leaveRequestHooks = createCrudHooks('leaveRequests', leaveRequestsApi)

export const approveForLeave = async ({ id, employeeId }: { id: string; employeeId: string }) => {
  await api.post(`/leave-request-forms/${id}/approve`, { employeeId })
}
