import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CrudApi, PageParams } from './crudApi'

/** TanStack Query hooks over a CrudApi. Every change refreshes the resource's queries. */
export function createCrudHooks<TEntity, TCreate, TUpdate = TCreate>(
  key: string,
  crud: CrudApi<TEntity, TCreate, TUpdate>,
  /** Other resources that display this one's data. */
  alsoRefresh: string[] = [],
) {
  function useRefresh() {
    const queryClient = useQueryClient()
    return () =>
      Promise.all(
        [key, ...alsoRefresh].map((name) => queryClient.invalidateQueries({ queryKey: [name] })),
      )
  }

  return {
    usePage: (params: PageParams) =>
      useQuery({
        queryKey: [key, 'page', params],
        queryFn: () => crud.getPage(params),
        placeholderData: keepPreviousData,
      }),

    useAll: () => useQuery({ queryKey: [key, 'all'], queryFn: crud.getAll }),

    useById: (id: string | undefined) =>
      useQuery({
        queryKey: [key, 'item', id],
        queryFn: () => crud.getById(id!),
        enabled: id !== undefined,
      }),

    useCreate: () => {
      const onSuccess = useRefresh()
      return useMutation({ mutationFn: crud.create, onSuccess })
    },

    useUpdate: () => {
      const onSuccess = useRefresh()
      return useMutation({
        mutationFn: ({ id, input }: { id: string; input: TUpdate }) => crud.update(id, input),
        onSuccess,
      })
    },

    useRemove: () => {
      const onSuccess = useRefresh()
      return useMutation({ mutationFn: crud.remove, onSuccess })
    },
  }
}

export type CrudHooks<TEntity, TCreate, TUpdate = TCreate> = ReturnType<
  typeof createCrudHooks<TEntity, TCreate, TUpdate>
>
