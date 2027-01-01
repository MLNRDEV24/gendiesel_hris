import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '../../components/Card'
import type { CountByLabel } from './api'

interface Props {
  title: string
  icon: LucideIcon
  rows: CountByLabel[]
  labelHeader: string
  countHeader: string
  emptyText: string
  children: ReactNode
}

/** A chart with its empty state and a table of the same numbers. */
export function ChartCard({ title, icon, rows, labelHeader, countHeader, emptyText, children }: Props) {
  if (rows.every((row) => row.count === 0)) {
    return (
      <Card title={title} icon={icon}>
        <p className="py-10 text-center text-sm text-muted-foreground-1">{emptyText}</p>
      </Card>
    )
  }

  return (
    <Card title={title} icon={icon}>
      {children}
      <details className="text-sm text-foreground">
        <summary className="cursor-pointer text-muted-foreground-1">View as table</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="border-b border-table-line text-muted-foreground-1">
              <th scope="col" className="py-1 text-start font-medium">{labelHeader}</th>
              <th scope="col" className="py-1 text-end font-medium">{countHeader}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-table-line tabular-nums">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="py-1">{row.label}</td>
                <td className="py-1 text-end">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  )
}
