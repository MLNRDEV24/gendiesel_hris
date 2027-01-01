import { GripVertical } from 'lucide-react'
import type { ReactNode } from 'react'
import { useColumnOrder } from './useColumnOrder'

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
  /** Where this table's column order is remembered. */
  name: string
  /** The number of the first row, so numbering carries on across pages. */
  firstIndex?: number
}

const heading = 'border border-table-line px-3 py-3 text-xs font-medium uppercase text-muted-foreground-1'
const cell = 'border border-table-line px-3 py-3 text-sm text-foreground'

/** A square-cornered grid: gray header, a light border on every cell, a row number and movable columns. */
export function DataTable<T>({ columns, rows, rowKey, emptyText, name, firstIndex = 1 }: Props<T>) {
  const { ordered, dragged, headerProps } = useColumnOrder(columns, name)

  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground-1">{emptyText}</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead className="bg-gray-100 dark:bg-white/10">
          <tr>
            <th scope="col" className={`${heading} w-12 text-center`}>#</th>
            {ordered.map((column) => (
              <th key={column.header} scope="col" {...headerProps(column.header)}
                className={`${heading} cursor-grab text-start focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus ${
                  dragged === column.header ? 'opacity-50' : ''
                }`}>
                <span className="flex items-center gap-x-1">
                  <GripVertical className="size-3.5 shrink-0" aria-hidden />
                  {column.header}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row)}>
              <td className={`${cell} text-center tabular-nums`}>{firstIndex + index}</td>
              {ordered.map((column) => (
                <td key={column.header} className={`${cell} ${column.wrap ? 'min-w-28' : 'whitespace-nowrap'}`}>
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
