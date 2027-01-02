import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { pageHooks, type PageViews } from './api'

const time = (date: string) => new Date(date).toLocaleString('en-GB')

const columns: Column<PageViews>[] = [
  { header: 'Page', cell: (p) => p.path },
  { header: 'Views', cell: (p) => p.views },
  { header: 'First viewed', cell: (p) => time(p.dateCreated) },
  { header: 'Last viewed', cell: (p) => time(p.dateUpdated ?? p.dateCreated) },
]

/** Read only: the counts are recorded as people open each screen. */
export function PagesSection() {
  return (
    <DataList
      title="Page views"
      hooks={pageHooks}
      columns={columns}
      rowKey={(p) => p.id}
      emptyText="No page has been viewed yet."
      hideInactiveFilter
    />
  )
}
