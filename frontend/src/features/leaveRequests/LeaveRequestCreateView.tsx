import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Alert, Spinner } from '../../components/Feedback'
import { SelectField, TextAreaField, TextField } from '../../components/Fields'
import { FormActions } from '../../components/FormActions'
import { choices } from '../../helpers/choices'
import { errorMessage } from '../../helpers/errorMessage'
import { employeeHooks } from '../employees/api'
import { leaveTypeHooks } from '../leaveTypes/api'
import { LEAVE_STATUSES, leaveRequestHooks, type LeaveRequest, type LeaveRequestInput } from './api'

/** The validation rules. The server checks everything again. */
const schemaFor = (canManage: boolean) =>
  z.object({
    employeeId: canManage ? z.string().min(1, 'Employee is required.') : z.string(),
    leaveTypeId: z.string().min(1, 'Leave type is required.'),
    status: z.string(),
    notes: z.string().trim().max(1000, 'Notes can be at most 1000 characters.'),
    dates: z
      .array(z.object({
        date: z.string().min(1, 'Choose a date.'),
        status: z.string(),
        notes: z.string().trim().max(500, 'Notes can be at most 500 characters.'),
      }))
      .min(1, 'Add at least one leave date.')
      .refine((dates) => new Set(dates.map((d) => d.date)).size === dates.length, 'Each date can be listed only once.'),
  })

type Values = z.infer<ReturnType<typeof schemaFor>>

const statusOptions = LEAVE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)

interface FormProps {
  canManage: boolean
  existing?: LeaveRequest
  busy: boolean
  onSubmit: (input: LeaveRequestInput) => void
  onCancel: () => void
}

function LeaveRequestFields({ canManage, existing, busy, onSubmit, onCancel }: FormProps) {
  const leaveTypes = leaveTypeHooks.useAll()
  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schemaFor(canManage)),
    defaultValues: {
      employeeId: existing?.employeeId ?? '',
      leaveTypeId: existing?.leaveTypeId ?? '',
      status: existing?.status ?? 'Pending',
      notes: existing?.notes ?? '',
      dates: existing
        ? existing.dates.map((d) => ({ date: d.date, status: d.status, notes: d.notes ?? '' }))
        : [{ date: '', status: 'Pending', notes: '' }],
    },
  })
  const { fields: dates, append, remove } = useFieldArray({ control, name: 'dates' })
  const showStatus = canManage && existing !== undefined

  // Wait for the choices, or the current one can't be preselected.
  if (leaveTypes.isPending) return <Spinner label="Loading…" />

  const submit = (values: Values) =>
    onSubmit({
      employeeId: values.employeeId || null,
      leaveTypeId: values.leaveTypeId,
      status: values.status,
      notes: values.notes || null,
      isActive: existing?.isActive ?? true,
      dates: values.dates.map((d) => ({ date: d.date, status: d.status, notes: d.notes || null })),
    })

  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
      {canManage && <EmployeeField existing={existing} error={errors.employeeId?.message} {...register('employeeId')} />}

      <SelectField label="Leave type" required error={errors.leaveTypeId?.message} {...register('leaveTypeId')}>
        <option value="" disabled>Choose…</option>
        {choices(
          (leaveTypes.data ?? []).map((t) => ({ id: t.id, name: t.title })),
          existing?.leaveTypeId,
          existing?.leaveTypeTitle,
        ).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </SelectField>

      {showStatus && (
        <SelectField label="Status"
          {...register('status', {
            // The dates follow the request, and can then be changed one by one.
            onChange: (event: { target: { value: string } }) =>
              dates.forEach((_, index) => setValue(`dates.${index}.status`, event.target.value)),
          })}>
          {statusOptions}
        </SelectField>
      )}

      <div className="sm:col-span-2">
        <TextAreaField label="Notes" rows={3} maxLength={1000} error={errors.notes?.message} {...register('notes')} />
      </div>

      <fieldset className="flex flex-col gap-3 sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold text-foreground">Leave dates</legend>
        {existing?.dates.some((d) => d.isUnpaid) && (
          <p className="text-sm text-muted-foreground-1">
            This request has leave without pay (LWOP), so those dates cannot be removed.
          </p>
        )}
        {dates.map((row, index) => (
          <div key={row.id} className="flex flex-wrap items-start gap-3">
            <TextField label="Date" type="date" required error={errors.dates?.[index]?.date?.message}
              {...register(`dates.${index}.date`)} />
            {showStatus && (
              <SelectField label="Date status" {...register(`dates.${index}.status`)}>{statusOptions}</SelectField>
            )}
            <div className="min-w-48 flex-1">
              <TextField label="Date notes" maxLength={500} error={errors.dates?.[index]?.notes?.message}
                {...register(`dates.${index}.notes`)} />
            </div>
            <Button variant="danger" className="mt-7" aria-label={`Remove date ${index + 1}`} title="Remove date"
              disabled={dates.length === 1 || existing?.dates.some((d) => d.isUnpaid && d.date === row.date)}
              onClick={() => remove(index)}>
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </div>
        ))}
        {(errors.dates?.root ?? errors.dates)?.message && (
          <span role="alert" className="text-xs text-destructive">{(errors.dates?.root ?? errors.dates)?.message}</span>
        )}
        <div>
          <Button variant="secondary" size="sm"
            onClick={() => append({ date: '', status: 'Pending', notes: '' })}>
            <Plus className="size-4" aria-hidden />
            Add date
          </Button>
        </div>
      </fieldset>

      <div className="sm:col-span-2">
        <FormActions editing={existing !== undefined} submitLabel={existing ? 'Save' : 'File for leave'}
          busy={busy} onCancel={onCancel} />
      </div>
    </form>
  )
}

/** Only admins and HR pick the employee, so only they fetch the list. */
function EmployeeField({ existing, ...props }: { existing?: LeaveRequest; error?: string } &
  ReturnType<ReturnType<typeof useForm<Values>>['register']>) {
  const employees = employeeHooks.useAll()
  const options = choices(
    (employees.data ?? []).map((e) => ({ id: e.id, name: `${e.firstName} ${e.lastName} (${e.employeeNumber})` })),
    existing?.employeeId,
    existing?.employeeName,
  )

  // Drawn only once the choices are here, or the current one can't be preselected.
  if (employees.isPending) return <Spinner label="Loading employees…" />

  return (
    <SelectField label="Employee" required {...props}>
      <option value="" disabled>Choose…</option>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </SelectField>
  )
}

/** Files a new leave request, or edits one when the route has an `:id`. */
export function LeaveRequestCreateView({ canManage }: { canManage: boolean }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const existing = leaveRequestHooks.useById(id)
  const create = leaveRequestHooks.useCreate()
  const update = leaveRequestHooks.useUpdate()

  const editing = id !== undefined
  const title = editing ? 'Edit leave request' : 'File for leave'
  const error = existing.error ?? create.error ?? update.error
  const goBack = () => void navigate('/leave-requests')

  const submit = (input: LeaveRequestInput) => {
    if (id) update.mutate({ id, input }, { onSuccess: goBack })
    else create.mutate(input, { onSuccess: goBack })
  }

  // Wait for a fresh copy: the inputs keep whatever value they start with.
  const loading = editing && !existing.isFetchedAfterMount

  return (
    <>
      <Breadcrumbs items={[{ label: 'Leave requests', to: '/leave-requests' }, { label: title }]} />

      <Card title={title}>
        {error && <Alert>{errorMessage(error)}</Alert>}

        {loading ? (
          <Spinner label="Loading…" />
        ) : (
          (!editing || existing.data !== undefined) && (
            <LeaveRequestFields key={id ?? 'new'} canManage={canManage} existing={existing.data}
              busy={create.isPending || update.isPending} onSubmit={submit} onCancel={goBack} />
          )
        )}
      </Card>
    </>
  )
}
