import type { ComponentPropsWithRef, InputHTMLAttributes, ReactNode } from 'react'

const control =
  'block w-full rounded-lg border-layer-line bg-layer px-3 py-2.5 text-sm text-foreground ' +
  'placeholder:text-muted-foreground-1 focus:border-primary-focus focus:ring-primary-focus'

interface Labelled {
  label: string
  /** Why the value was rejected, shown under the control. */
  error?: string
}

function Field({ label, error, children }: Labelled & { children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1.5 block text-xs text-destructive">{error}</span>}
    </label>
  )
}

export function TextField({ label, error, ...props }: Labelled & ComponentPropsWithRef<'input'>) {
  return (
    <Field label={label} error={error}>
      <input className={control} aria-invalid={error !== undefined} {...props} />
    </Field>
  )
}

export function TextAreaField({ label, error, ...props }: Labelled & ComponentPropsWithRef<'textarea'>) {
  return (
    <Field label={label} error={error}>
      <textarea className={control} rows={1} aria-invalid={error !== undefined} {...props} />
    </Field>
  )
}

export function SelectField({ label, error, ...props }: Labelled & ComponentPropsWithRef<'select'>) {
  return (
    <Field label={label} error={error}>
      <select className={control} aria-invalid={error !== undefined} {...props} />
    </Field>
  )
}

export function Checkbox({ label, ...props }: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="inline-flex items-center gap-x-2 text-sm text-foreground">
      <input
        type="checkbox"
        className="shrink-0 rounded-sm border-line-3 bg-layer text-primary checked:border-primary-checked checked:bg-primary-checked focus:ring-primary"
        {...props}
      />
      {label}
    </label>
  )
}
