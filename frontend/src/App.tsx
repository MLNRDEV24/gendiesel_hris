import { Button } from './components/Button'
import { Alert, Spinner } from './components/Feedback'
import { useAuth } from './features/auth/useAuth'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'

export default function App() {
  const { token, me, signIn, signOut } = useAuth()

  if (!token) return <LoginPage signIn={signIn} />
  if (me.isPending) return <Spinner label="Loading…" />

  if (me.isError) {
    return (
      <main className="mx-auto flex max-w-sm flex-col gap-4 px-4 py-20">
        <Alert>Your session could not be loaded.</Alert>
        <Button onClick={signOut}>Back to sign in</Button>
      </main>
    )
  }

  return <DashboardPage user={me.data} onSignOut={signOut} />
}
