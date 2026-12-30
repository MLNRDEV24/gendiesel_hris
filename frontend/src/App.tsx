import { useAuth } from './features/auth/useAuth'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { LoginPage } from './features/auth/LoginPage'

export default function App() {
  const { token, me, signIn, signOut } = useAuth()

  if (!token) return <LoginPage signIn={signIn} />
  if (me.isPending) return <p className="card">Loading…</p>

  if (me.isError) {
    return (
      <section className="card">
        <p className="error" role="alert">Your session could not be loaded.</p>
        <button type="button" onClick={signOut}>Back to sign in</button>
      </section>
    )
  }

  return <DashboardPage user={me.data} onSignOut={signOut} />
}
