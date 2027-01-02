import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

// Tailwind only builds classes it can read in full, so each colour spells them out.
const colors = {
  green: 'bg-green-300 text-green-500',
  blue: 'bg-blue-600 text-white',
  teal: 'bg-teal-700 text-white',
  rose: 'bg-rose-600 text-white',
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
  /** The background behind the icon. */
  color?: StatCardColor
}

/** A clickable white card showing one number beside a coloured icon. */
export function StatCard({ header, subheader, value, icon: Icon, to, color = 'green' }: Props) {
  return (
    <Link to={to}
      className="flex items-center gap-4 rounded-2xl border border-card-line bg-card p-4 shadow-2xs hover:bg-layer-hover focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-focus md:p-5">
      <span className={`flex shrink-0 rounded-2xl p-3.5 ${colors[color]}`}>
        <Icon className="size-7" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{header}</span>
        {subheader && <span className="block text-xs text-muted-foreground-1">{subheader}</span>}
        <span className="mt-1 block text-3xl font-semibold text-foreground">{value.toLocaleString()}</span>
      </span>
    </Link>
  )
}
