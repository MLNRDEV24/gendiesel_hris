import { api } from '../../helpers/apiClient'
import { createCrudApi } from '../../helpers/crudApi'
import { createCrudHooks } from '../../helpers/crudHooks'

export interface PageViews {
  id: string
  path: string
  views: number
  /** The first view. */
  dateCreated: string
  /** The latest view; null after only one. */
  dateUpdated: string | null
}

// The counts are read only, so only the reading calls of these are used.
export const pagesApi = createCrudApi<PageViews, never>('/pages')

export const pageHooks = createCrudHooks('pages', pagesApi)

export const recordPageView = (path: string) => api.post('/pages/views', { path })
