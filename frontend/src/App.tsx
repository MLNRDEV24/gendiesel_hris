import { useAuth } from './hooks/useAuth'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'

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
