import type { FormEvent } from 'react'
import { SelectField, TextAreaField, TextField } from './Fields'
import { FormActions } from './FormActions'

/** One input. Only `name` and `value` are required; the rest is presentation and browser validation. */
export interface InputField<TName extends string = string> {
  name: TName
  /** Starting value; empty for a new record. */
  value: string
  /** Defaults to the name. */
  label?: string
  type?: 'text' | 'email' | 'date' | 'number' | 'password' | 'textarea' | 'select'
  required?: boolean
  maxLength?: number
  /** Choices for a `select`. */
  options?: { value: string; label: string }[]
}

export type FormValues<TName extends string = string> = Record<TName, string>

export interface FormBuilderProps<TName extends string> {
  fields: InputField<TName>[]
  submitLabel: string
  /** True when changing an existing record rather than adding one. */
  editing?: boolean
  busy?: boolean
  onSubmit: (values: FormValues<TName>) => void
  onCancel?: () => void
}

function Control({ field }: { field: InputField }) {
  const { name, value, label = name, type = 'text', required, maxLength, options = [] } = field
  const shared = { name, label, required, defaultValue: value }

  if (type === 'textarea') return <TextAreaField {...shared} maxLength={maxLength} rows={4} />

  if (type === 'select') {
    return (
      <SelectField {...shared}>
        <option value="" disabled>Choose…</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </SelectField>
    )
  }

  return <TextField {...shared} type={type} maxLength={maxLength} />
}

export function FormBuilder<TName extends string>({
  fields,
  submitLabel,
  editing = false,
  busy = false,
  onSubmit,
  onCancel,
}: FormBuilderProps<TName>) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = Object.fromEntries(
      fields.map(({ name }) => [name, String(data.get(name) ?? '').trim()]),
    ) as FormValues<TName>

    onSubmit(values)
  }

  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
      {fields.map((field) => (
        <div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : undefined}>
          <Control field={field} />
        </div>
      ))}
      <div className="sm:col-span-2">
        <FormActions editing={editing} submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
      </div>
    </form>
  )
}
