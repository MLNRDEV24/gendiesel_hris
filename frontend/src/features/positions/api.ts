import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface Position {
  id: string
  name: string
  description: string | null
  departmentId: string | null
  departmentName: string | null
  isActive: boolean
  dateCreated: string
  dateUpdated: string | null
}

export interface PositionInput {
  name: string
  description: string | null
  departmentId: string | null
  isActive: boolean
}

export const positionsApi = createCrudApi<Position, PositionInput>('/positions')

export const positionHooks = createCrudHooks('positions', positionsApi, ['employees'])
