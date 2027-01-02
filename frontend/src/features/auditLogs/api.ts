import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface AuditLog {
  id: string
  action: string
  method: string
  path: string
  statusCode: number
  userId: string | null
  employeeId: string | null
  userEmail: string | null
  /** JSON text, with passwords and tokens masked. */
  requestBody: string | null
  dateCreated: string
}

// The log is read only, so only the reading calls of these are used.
export const auditLogsApi = createCrudApi<AuditLog, never>('/audit-logs')

export const auditLogHooks = createCrudHooks('auditLogs', auditLogsApi)
