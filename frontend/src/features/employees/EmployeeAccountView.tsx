import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { Card } from '../../components/Card'
import { Alert, Spinner } from '../../components/Feedback'
import { FormBuilder } from '../../components/FormBuilder'
import { errorMessage } from '../../helpers/errorMessage'
import { roleHooks } from '../roles/api'
import { createAccount, employeeHooks } from './api'

/** Gives one employee their sign-in account. */
export function EmployeeAccountView() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const employee = employeeHooks.useById(id)
  const roles = roleHooks.usePage({ page: 1, rowsPerPage: 100 })
  const create = useMutation({
    mutationFn: (input: { password: string; roleId: string }) => createAccount(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  })

  const error = employee.error ?? roles.error ?? create.error
  const person = employee.data

  return (
    <>
      <Link to="/employees" className="inline-flex items-center gap-x-1 self-start text-sm text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Back to list
      </Link>

      <Card title="Create account">
        {error && <Alert>{errorMessage(error)}</Alert>}

        {!person || !roles.data ? (
          !error && <Spinner label="Loading…" />
        ) : create.data?.linkedExisting ? (
          <p role="status" className="text-sm text-foreground">
            An account for {person.email} already existed and is now linked to this employee. Its password and
            role were not changed.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground-1">
              {person.firstName} {person.lastName} will sign in with {person.email}. If an account with that email
              already exists, it is linked instead and keeps its password and role.
            </p>
            <FormBuilder
              fields={[
                { name: 'password' as const, value: '', label: 'Password', type: 'password' as const },
                {
                  name: 'roleId' as const,
                  value: '',
                  label: 'Role',
                  type: 'select' as const,
                  required: true,
                  options: roles.data.items.map((role) => ({ value: role.id, label: role.name })),
                },
              ]}
              submitLabel="Create account"
              busy={create.isPending}
              onSubmit={(values) => create.mutate(values, {
                onSuccess: (account) => { if (!account.linkedExisting) void navigate('/employees') },
              })}
              onCancel={() => void navigate('/employees')}
            />
          </>
        )}
      </Card>
    </>
  )
}
