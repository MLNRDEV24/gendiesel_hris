import type { UseQueryResult } from '@tanstack/react-query'
import type { PagedResult, PageParams } from '../helpers/crudApi'
import { errorMessage } from '../helpers/errorMessage'
import { useListParams } from '../helpers/useListParams'
import { Breadcrumbs } from './Breadcrumbs'
import { DataTable, type Column } from './DataTable'
import { Alert, Spinner } from './Feedback'
import { PageHeader } from './PageHeader'
import { Pagination } from './Pagination'
import { TableToolbar } from './TableToolbar'

interface Props<T> {
  title: string
  /** The resource's hooks; the list is loaded with its get hook, `usePage`. */
  hooks: { usePage: (params: PageParams) => UseQueryResult<PagedResult<T>> }
  columns: Column<T>[]
  rowKey: (row: T) => string
  emptyText: string
  /** Text and route of the button that opens the create view; omit to hide it. */
  add?: { label: string; to: string }
  /** A failed change to one of the rows. */
  error?: Error | null
  /** For records that are never deactivated. */
  hideInactiveFilter?: boolean
}

/** A whole list screen: search, rows per page, the numbered table and the page buttons. */
export function DataList<T>({ title, hooks, columns, rowKey, emptyText, add, error, hideInactiveFilter }: Props<T>) {
  const view = useListParams()
  const list = hooks.usePage(view.params)

  // Deactivating the last row of the last page would otherwise leave an empty page.
  const totalPages = Math.max(list.data?.totalPages ?? 1, 1)
  if (list.data && !list.isPlaceholderData && view.page > totalPages) view.setPage(totalPages)

  const failure = error ?? list.error

  return (
    <>
      <Breadcrumbs items={[{ label: title }]} />
      <PageHeader label={title} url={add?.to} buttonLabel={add?.label} />

      <div className="flex flex-col gap-4">
        {failure && <Alert>{errorMessage(failure)}</Alert>}

        <TableToolbar search={view.search} onSearch={view.setSearch}
          showInactive={view.showInactive}
          onShowInactive={hideInactiveFilter ? undefined : view.setShowInactive}
          rowsPerPage={view.rowsPerPage} onRowsPerPage={view.setRowsPerPage} />

        {list.isPending ? (
          <Spinner label="Loading…" />
        ) : (
          <DataTable name={title} columns={columns} rows={list.data?.items ?? []} rowKey={rowKey}
            firstIndex={list.data ? (list.data.page - 1) * list.data.rowsPerPage + 1 : 1}
            emptyText={view.params.search ? 'Nothing matches your search.' : emptyText} />
        )}

        <Pagination label={`${title} pages`} page={view.page} totalPages={totalPages}
          totalCount={list.data?.totalCount ?? 0} onChange={view.setPage} />
      </div>
    </>
  )
}
