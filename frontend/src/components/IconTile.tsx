import type { LucideIcon } from 'lucide-react'

/** Background and icon colour, in light and dark mode. */
const colors = {
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400',
  violet: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
  emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
  cyan: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400',
  red: 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400',
}

const sizes = {
  sm: { box: 'size-8 rounded-md', icon: 'size-4' },
  lg: { box: 'size-12 rounded-lg', icon: 'size-6' },
}

export type IconColor = keyof typeof colors

interface Props {
  icon: LucideIcon
  color: IconColor
  size?: keyof typeof sizes
}

/** An icon on a coloured square. Decorative, so always pair it with a text label. */
export function IconTile({ icon: Icon, color, size = 'sm' }: Props) {
  return (
    <span className={`flex shrink-0 items-center justify-center ${sizes[size].box} ${colors[color]}`}>
      <Icon className={sizes[size].icon} aria-hidden />
    </span>
  )
}
