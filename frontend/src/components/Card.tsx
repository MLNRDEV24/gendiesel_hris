import type { ReactNode } from 'react'

export function Card({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-card-line bg-card shadow-2xs">
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-card-divider px-4 py-3 md:px-5">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          {actions}
        </header>
      )}
      <div className="flex flex-col gap-4 p-4 md:p-5">{children}</div>
    </section>
  )
}
