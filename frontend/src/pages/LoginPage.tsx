import { isAxiosError } from 'axios'
import type { FormEvent } from 'react'
import type { useAuth } from '../hooks/useAuth'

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
    <form className="card" onSubmit={submit}>
      <h1>Gendiesel HRIS</h1>
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {signIn.isError && (
        <p className="error" role="alert">
          {rejected ? 'Wrong email or password.' : 'Could not reach the server.'}
        </p>
      )}
      <button type="submit" disabled={signIn.isPending}>
        {signIn.isPending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
