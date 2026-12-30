import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

const control =
  'block w-full rounded-lg border-layer-line bg-layer px-3 py-2.5 text-sm text-foreground ' +
  'placeholder:text-muted-foreground-1 focus:border-primary-focus focus:ring-primary-focus'

interface Labelled {
  label: string
}

function Field({ label, children }: Labelled & { children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-foreground">{label}</span>
      {children}
    </label>
  )
}

export function TextField({ label, ...props }: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label}>
      <input className={control} {...props} />
    </Field>
  )
}

export function TextAreaField({ label, ...props }: Labelled & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label}>
      <textarea className={control} rows={1} {...props} />
    </Field>
  )
}

export function SelectField({ label, ...props }: Labelled & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field label={label}>
      <select className={control} {...props} />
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
