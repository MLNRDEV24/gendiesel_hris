import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import {
  useForm, useWatch, type Control as FormControl, type UseFormGetValues, type UseFormRegisterReturn,
  type UseFormSetValue,
} from 'react-hook-form'
import { z } from 'zod'
import { SelectField, TextAreaField, TextField } from './Fields'
import { FormActions } from './FormActions'

/** One input. Only `name` and `value` are required; the rest is presentation and browser validation. */
export interface InputField<TName extends string = string> {
  name: TName
  /** Starting value; empty for a new record. */
  value: string
  /** Defaults to the name. */
  label?: string
  type?: 'text' | 'email' | 'tel' | 'date' | 'number' | 'password' | 'textarea' | 'select'
  required?: boolean
  minLength?: number
  /** For phone numbers: how many digits there must be at least. */
  minDigits?: number
  maxLength?: number
  /** Choices for a `select`. With `dependsOn`, each says which value of that field it belongs to. */
  options?: { value: string; label: string; parent?: string | null }[]
  /** Another field of the form: a `select` then only offers the choices belonging to its value. */
  dependsOn?: TName
  /** What the empty choice says. */
  placeholder?: string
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

/** The validation rules the field list describes. The server checks everything again. */
function schemaFor(fields: InputField[]) {
  return z.object(
    Object.fromEntries(
      fields.map(({ name, label = name, type, required, minLength, minDigits, maxLength }) => {
        // A password is sent exactly as typed, which is how the sign-in form sends it.
        let rule = type === 'password' ? z.string() : z.string().trim()
        if (required) rule = rule.min(1, `${label} is required.`)
        if (minLength) {
          rule = rule.refine((v) => v === '' || v.length >= minLength, `${label} needs at least ${minLength} characters.`)
        }
        if (minDigits) {
          rule = rule.refine(
            (v) => v === '' || (/^[0-9 +().-]+$/.test(v) && v.replace(/\D/g, '').length >= minDigits),
            `${label} needs at least ${minDigits} digits, using only numbers, spaces and + - ( ) .`,
          )
        }
        if (maxLength) rule = rule.max(maxLength, `${label} can be at most ${maxLength} characters.`)
        if (type === 'email') {
          rule = rule.refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address.')
        }
        return [name, rule]
      }),
    ),
  )
}

interface ControlProps {
  field: InputField
  registration: UseFormRegisterReturn
  error?: string
}

function Control({ field, registration, error }: ControlProps) {
  const { name, value, label = name, type = 'text', required, maxLength, options = [], placeholder } = field
  const shared = { ...registration, label, error, required, defaultValue: value }

  if (type === 'textarea') return <TextAreaField {...shared} maxLength={maxLength} rows={4} />

  if (type === 'select') {
    return (
      <SelectField {...shared}>
        <option value="" disabled={required}>{placeholder ?? (required ? 'Choose…' : 'None')}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </SelectField>
    )
  }

  return <TextField {...shared} type={type} maxLength={maxLength} />
}

interface DependentProps extends ControlProps {
  control: FormControl<Record<string, string>>
  getValues: UseFormGetValues<Record<string, string>>
  setValue: UseFormSetValue<Record<string, string>>
}

/** A select whose choices follow another field. A choice that no longer fits is cleared. */
function DependentControl({ field, control, getValues, setValue, ...rest }: DependentProps) {
  const parent = useWatch({ control, name: field.dependsOn! })
  const options = (field.options ?? []).filter((option) => option.parent === parent)

  // The browser would show another choice while the form still held the old one.
  useEffect(() => {
    const value = getValues(field.name)
    if (value && !options.some((option) => option.value === value)) setValue(field.name, '')
  })

  const placeholder = !parent ? field.placeholder : options.length === 0 ? 'None available' : undefined
  return <Control {...rest} field={{ ...field, options, placeholder }} />
}

export function FormBuilder<TName extends string>({
  fields,
  submitLabel,
  editing = false,
  busy = false,
  onSubmit,
  onCancel,
}: FormBuilderProps<TName>) {
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<Record<string, string>>({
    resolver: zodResolver(schemaFor(fields)),
    defaultValues: Object.fromEntries(fields.map(({ name, value }) => [name, value])),
  })

  return (
    // noValidate: the messages come from zod, not from the browser's pop-ups.
    <form className="grid gap-4 sm:grid-cols-2" noValidate
      onSubmit={(event) => void handleSubmit((values) => onSubmit(values as FormValues<TName>))(event)}>
      {fields.map((field) => (
        <div key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : undefined}>
          {field.dependsOn ? (
            <DependentControl field={field} registration={register(field.name)} error={errors[field.name]?.message}
              control={control} getValues={getValues} setValue={setValue} />
          ) : (
            <Control field={field} registration={register(field.name)} error={errors[field.name]?.message} />
          )}
        </div>
      ))}
      <div className="sm:col-span-2">
        <FormActions editing={editing} submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
      </div>
    </form>
  )
}
