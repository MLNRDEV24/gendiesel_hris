import type { ReactNode } from 'react'

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-100 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-800/10 dark:text-red-500"
    >
      {children}
    </div>
  )
}

const tones = {
  success: 'bg-teal-100 text-teal-800 dark:bg-teal-500/10 dark:text-teal-500',
  warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-500',
  danger: 'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-500',
  neutral: 'bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-white',
}

export type Tone = keyof typeof tones

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-x-2 py-4 text-sm text-muted-foreground-1">
      <span className="inline-block size-4 animate-spin rounded-full border-3 border-current border-t-transparent text-primary" />
      {label}
    </div>
  )
}
