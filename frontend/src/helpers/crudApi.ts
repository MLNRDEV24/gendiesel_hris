import { api } from './apiClient'

export interface PagedResult<T> {
  items: T[]
  page: number
  rowsPerPage: number
  totalCount: number
  totalPages: number
}

export interface PageParams {
  page: number
  rowsPerPage: number
  /** Only records containing this text. */
  search?: string
  /** Extra query-string filters for the resource. */
  [filter: string]: string | number | boolean | undefined
}

/** CRUD calls for any REST resource that follows the API's conventions. */
export function createCrudApi<TEntity, TCreate, TUpdate = TCreate>(path: string) {
  const getPage = async (params: PageParams) =>
    (await api.get<PagedResult<TEntity>>(path, { params })).data

  return {
    getPage,
    /** Every active record, for drop-downs. The server sends at most 100 at a time. */
    getAll: async () => {
      const items: TEntity[] = []
      for (let page = 1, totalPages = 1; page <= totalPages; page++) {
        const result = await getPage({ page, rowsPerPage: 100 })
        items.push(...result.items)
        totalPages = result.totalPages
      }
      return items
    },
    getById: async (id: string) => (await api.get<TEntity>(`${path}/${id}`)).data,
    create: async (input: TCreate) => (await api.post<TEntity>(path, input)).data,
    update: async (id: string, input: TUpdate) =>
      (await api.put<TEntity>(`${path}/${id}`, input)).data,
    remove: async (id: string) => {
      await api.delete(`${path}/${id}`)
    },
  }
}

export type CrudApi<TEntity, TCreate, TUpdate = TCreate> = ReturnType<
  typeof createCrudApi<TEntity, TCreate, TUpdate>
>
