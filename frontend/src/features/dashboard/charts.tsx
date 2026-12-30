import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CountByLabel } from './api'

const tick = { fill: 'var(--muted-foreground-1)', fontSize: 12 }
const axisLine = { stroke: 'var(--chart-axis)' }

const tooltip = {
  cursor: { fill: 'var(--muted)', opacity: 0.6 },
  contentStyle: {
    background: 'var(--card)',
    border: '1px solid var(--card-line)',
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: 'var(--foreground)' },
  itemStyle: { color: 'var(--foreground)' },
}

const shorten = (text: string) => (text.length > 18 ? `${text.slice(0, 17)}…` : text)

/** Horizontal bars with the value at the tip. A row's `fill` overrides the series colour. */
export function CategoryBars({ rows, unit }: { rows: (CountByLabel & { fill?: string })[]; unit: string }) {
  return (
    <ResponsiveContainer width="100%" height={rows.length * 40 + 8}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" width={130} interval={0} tick={tick} tickFormatter={shorten}
          axisLine={axisLine} tickLine={false} />
        <Tooltip {...tooltip} />
        <Bar dataKey="count" name={unit} fill="var(--chart-series)" barSize={20} radius={[0, 4, 4, 0]}
          isAnimationActive={false}>
          <LabelList dataKey="count" position="right" fill="var(--foreground)" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MonthlyColumns({ rows, unit }: { rows: CountByLabel[]; unit: string }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        {/* "Jan 2026" is shown as "Jan"; the tooltip and table keep the year. */}
        <XAxis dataKey="label" tick={tick} tickFormatter={(label: string) => label.slice(0, 3)}
          axisLine={axisLine} tickLine={false} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip {...tooltip} />
        <Bar dataKey="count" name={unit} fill="var(--chart-series)" maxBarSize={24} radius={[4, 4, 0, 0]}
          isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}
