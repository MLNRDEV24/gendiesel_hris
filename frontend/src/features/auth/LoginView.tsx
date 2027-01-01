import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import logo from '../../assets/gendiesel-logo.png'
import { Button } from '../../components/Button'
import { Alert } from '../../components/Feedback'
import { TextField } from '../../components/Fields'
import type { useAuth } from './useAuth'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Password is required.'),
})

export function LoginView({ signIn }: { signIn: ReturnType<typeof useAuth>['signIn'] }) {
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  const rejected = isAxiosError(signIn.error) && signIn.error.response?.status === 401
  const Toggle = showPassword ? EyeOff : Eye

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-card-line bg-card p-5 shadow-2xs sm:p-8">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <img src={logo} alt="Gendiesel Philippines Inc." className="w-64 max-w-full" />
          <h1 className="text-lg font-semibold text-foreground">Human Resource Information System</h1>
          <p className="text-sm text-muted-foreground-1">Sign in to your account</p>
        </div>
        <form className="flex flex-col gap-4" noValidate
          onSubmit={(event) => void handleSubmit((values) => signIn.mutate(values))(event)}>
          <TextField label="Email" type="email" autoComplete="username" error={errors.email?.message}
            {...register('email')} />
          <div>
            <TextField label="Password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              error={errors.password?.message} {...register('password')} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="mt-2 inline-flex items-center gap-x-1.5 text-xs text-muted-foreground-1 hover:text-foreground">
              <Toggle className="size-3.5" aria-hidden />
              {showPassword ? 'Hide password' : 'Show password'}
            </button>
          </div>
          {signIn.isError && <Alert>{rejected ? 'Wrong email or password.' : 'Could not reach the server.'}</Alert>}
          <Button type="submit" disabled={signIn.isPending}>
            <LogIn className="size-4" aria-hidden />
            {signIn.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
