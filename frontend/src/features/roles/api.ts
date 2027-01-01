import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface RoleInput {
  name: string
  description: string | null
  isActive: boolean
}

export interface Role extends RoleInput {
  id: string
  /** Used by the app's own permission checks, so it cannot be renamed or deactivated. */
  isBuiltIn: boolean
  dateCreated: string
  dateUpdated: string | null
}

export const rolesApi = createCrudApi<Role, RoleInput>('/roles')

export const roleHooks = createCrudHooks('roles', rolesApi)
