import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface Department {
  id: string
  name: string
  description: string | null
  isActive: boolean
  dateCreated: string
  dateUpdated: string | null
}

export interface DepartmentInput {
  name: string
  description: string | null
  isActive: boolean
}

export const departmentsApi = createCrudApi<Department, DepartmentInput>('/departments')

export const departmentHooks = createCrudHooks('departments', departmentsApi, ['employees', 'positions'])
