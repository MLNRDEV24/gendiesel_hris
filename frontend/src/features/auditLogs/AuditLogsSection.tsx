import { DataList } from '../../components/DataList'
import type { Column } from '../../components/DataTable'
import { Badge, type Tone } from '../../components/Feedback'
import { auditLogHooks, type AuditLog } from './api'

const tone = (statusCode: number): Tone =>
  statusCode >= 500 ? 'danger' : statusCode >= 400 ? 'warning' : 'success'

const columns: Column<AuditLog>[] = [
  { header: 'Time', cell: (a) => new Date(a.dateCreated).toLocaleString('en-GB') },
  { header: 'User', cell: (a) => a.userEmail ?? 'Not signed in' },
  { header: 'Action', cell: (a) => a.action },
  { header: 'Request', cell: (a) => <span className="block min-w-72 break-all">{a.method} {a.path}</span>, wrap: true },
  { header: 'Response code', cell: (a) => <Badge tone={tone(a.statusCode)}>{a.statusCode}</Badge> },
  {
    header: 'JSON body',
    cell: (a) => a.requestBody && (
      <details>
        <summary className="cursor-pointer text-primary">View</summary>
        <pre className="mt-2 max-w-sm whitespace-pre-wrap break-all text-xs">
          {JSON.stringify(JSON.parse(a.requestBody), null, 2)}
        </pre>
      </details>
    ),
  },
]

/** Read only: entries cannot be added, changed or removed. */
export function AuditLogsSection() {
  return (
    <DataList
      title="Audit log"
      hooks={auditLogHooks}
      columns={columns}
      rowKey={(a) => a.id}
      emptyText="Nothing has been recorded yet."
      hideInactiveFilter
    />
  )
}
