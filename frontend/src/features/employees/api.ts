import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface EmployeeInput {
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  /** yyyy-MM-dd */
  hireDate: string
  departmentId: string
  positionId: string
  isActive: boolean
}

export interface Employee extends EmployeeInput {
  id: string
  departmentName: string
  positionName: string
  dateCreated: string
  dateUpdated: string | null
}

export const employeesApi = createCrudApi<Employee, EmployeeInput>('/employees')

export const employeeHooks = createCrudHooks('employees', employeesApi)
