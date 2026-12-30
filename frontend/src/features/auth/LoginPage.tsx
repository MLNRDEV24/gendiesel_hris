import { isAxiosError } from 'axios'
import type { FormEvent } from 'react'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Feedback'
import { TextField } from '../../components/Fields'
import type { useAuth } from './useAuth'

export function LoginPage({ signIn }: { signIn: ReturnType<typeof useAuth>['signIn'] }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    signIn.mutate({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
  }

  const rejected = isAxiosError(signIn.error) && signIn.error.response?.status === 401

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-card-line bg-card p-4 shadow-2xs sm:p-7">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-foreground">Gendiesel HRIS</h1>
          <p className="mt-2 text-sm text-muted-foreground-1">Sign in to your account</p>
        </div>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <TextField label="Email" name="email" type="email" autoComplete="username" required />
          <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
          {signIn.isError && <Alert>{rejected ? 'Wrong email or password.' : 'Could not reach the server.'}</Alert>}
          <Button type="submit" disabled={signIn.isPending}>
            {signIn.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
