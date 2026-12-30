import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import type { CrudHooks } from '../helpers/crudHooks'
import { errorMessage } from '../helpers/errorMessage'
import { Card } from './Card'
import { Alert, Spinner } from './Feedback'
import { FormBuilder, type FormValues, type InputField } from './FormBuilder'

interface Props<TEntity, TInput, TName extends string> {
  /** Lower-case singular, e.g. "department". */
  noun: string
  /** The list page to return to. */
  backTo: string
  hooks: CrudHooks<TEntity, TInput>
  /** The inputs; `existing` is undefined when creating. */
  fields: (existing?: TEntity) => InputField<TName>[]
  toInput: (values: FormValues<TName>, existing?: TEntity) => TInput
}

/** A page that creates a record, or edits one when the route has an `:id`. */
export function CreateView<TEntity, TInput, TName extends string>({
  noun,
  backTo,
  hooks,
  fields,
  toInput,
}: Props<TEntity, TInput, TName>) {
  const { id } = useParams()
  const navigate = useNavigate()
  const existing = hooks.useById(id)
  const create = hooks.useCreate()
  const update = hooks.useUpdate()

  const editing = id !== undefined
  const title = `${editing ? 'Edit' : 'New'} ${noun}`
  const error = existing.error ?? create.error ?? update.error
  const goBack = () => void navigate(backTo)

  const submit = (values: FormValues<TName>) => {
    const input = toInput(values, existing.data)
    if (id) update.mutate({ id, input }, { onSuccess: goBack })
    else create.mutate(input, { onSuccess: goBack })
  }

  // Wait for a fresh copy: the inputs keep whatever value they start with.
  const loading = editing && !existing.isFetchedAfterMount

  return (
    <>
      <Link to={backTo} className="inline-flex items-center gap-x-1 self-start text-sm text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Back to list
      </Link>

      <Card title={title}>
        {error && <Alert>{errorMessage(error)}</Alert>}

        {loading ? (
          <Spinner label="Loading…" />
        ) : (
          (!editing || existing.data !== undefined) && (
            <FormBuilder
              key={id ?? 'new'}
              fields={fields(existing.data)}
              editing={editing}
              submitLabel={editing ? 'Save' : `Add ${noun}`}
              busy={create.isPending || update.isPending}
              onSubmit={submit}
              onCancel={goBack}
            />
          )
        )}
      </Card>
    </>
  )
}
