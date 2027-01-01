import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title?: string
  /** Shown before the title. */
  icon?: LucideIcon
  actions?: ReactNode
  children: ReactNode
}

export function Card({ title, icon: Icon, actions, children }: Props) {
  return (
    <section className="rounded-xl border border-card-line bg-card shadow-2xs">
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-card-divider px-4 py-3 md:px-5">
          <h2 className="flex items-center gap-x-2 text-lg font-semibold text-foreground">
            {Icon && <Icon className="size-5 shrink-0 text-muted-foreground-1" aria-hidden />}
            {title}
          </h2>
          {actions}
        </header>
      )}
      <div className="flex flex-col gap-4 p-4 md:p-5">{children}</div>
    </section>
  )
}
