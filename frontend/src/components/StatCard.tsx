import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

// Tailwind only builds classes it can read in full, so each colour spells them out.
const colors = {
  purple: { card: 'bg-purple-600 hover:bg-purple-700 focus-visible:ring-purple-400', soft: 'text-purple-100' },
  blue: { card: 'bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-400', soft: 'text-blue-100' },
  teal: { card: 'bg-teal-700 hover:bg-teal-800 focus-visible:ring-teal-400', soft: 'text-teal-100' },
  rose: { card: 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-400', soft: 'text-rose-100' },
}

export type StatCardColor = keyof typeof colors

interface Props {
  header: string
  /** A line saying what the number counts. */
  subheader?: string
  value: number
  icon: LucideIcon
  /** The page the card opens. */
  to: string
  color?: StatCardColor
}

/** A coloured, clickable card showing one number. */
export function StatCard({ header, subheader, value, icon: Icon, to, color = 'purple' }: Props) {
  const { card, soft } = colors[color]

  return (
    <Link to={to}
      className={`flex items-center gap-4 rounded-2xl p-4 shadow-2xs focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 md:p-5 ${card}`}>
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/20">
        <Icon className="size-7 text-white" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{header}</span>
        {subheader && <span className={`block text-xs ${soft}`}>{subheader}</span>}
        <span className="mt-1 block text-3xl font-semibold text-white">{value.toLocaleString()}</span>
      </span>
    </Link>
  )
}
