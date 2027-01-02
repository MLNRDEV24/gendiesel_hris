import { api } from '../../helpers/apiClient'
import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface EmployeeInput {
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  /** yyyy-MM-dd */
  hireDate: string
  departmentId: string
  positionId: string
  /** Another employee, or null. */
  managerId: string | null
  isActive: boolean
  /** Only when creating: the sign-in account to make along with the employee. */
  account?: { password: string; roleId: string | null }
}

export interface Employee extends EmployeeInput {
  id: string
  departmentName: string
  /** The employee's sign-in account, if any. */
  userId: string | null
  withAccount: boolean
  managerName: string | null
  positionName: string
  dateCreated: string
  dateUpdated: string | null
}

export const employeesApi = createCrudApi<Employee, EmployeeInput>('/employees')

export const employeeHooks = createCrudHooks('employees', employeesApi)

export const createAccount = async (employeeId: string, input: { password: string; roleId: string }) =>
  (await api.post<{ userId: string; linkedExisting: boolean }>(`/employees/${employeeId}/account`, input)).data
