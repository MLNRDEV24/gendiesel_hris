import type { ReactNode } from 'react'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  /** Allow long text to wrap instead of widening the table. */
  wrap?: boolean
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  emptyText: string
}

export function DataTable<T>({ columns, rows, rowKey, emptyText }: Props<T>) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground-1">{emptyText}</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-table-line">
      <table className="min-w-full divide-y divide-table-line">
        <thead className="bg-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col"
                className="px-4 py-3 text-start text-xs font-medium uppercase text-muted-foreground-1">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-table-line">
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td key={column.header}
                  className={`px-4 py-3 text-sm text-foreground ${column.wrap ? 'min-w-48' : 'whitespace-nowrap'}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
