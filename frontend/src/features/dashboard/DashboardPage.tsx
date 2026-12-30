import type { CurrentUser } from '../auth/api'
import { useNotifications } from '../notifications/useNotifications'

export function DashboardPage({ user, onSignOut }: { user: CurrentUser; onSignOut: () => void }) {
  const { connected, messages } = useNotifications()

  return (
    <section className="card">
      <h1>Gendiesel HRIS</h1>
      <p>
        Signed in as <strong>{user.firstName} {user.lastName}</strong> ({user.roles.join(', ')})
      </p>
      <p>Live updates: {connected ? 'connected' : 'disconnected'}</p>
      <h2>Notifications</h2>
      {messages.length === 0 ? (
        <p>None yet.</p>
      ) : (
        <ul>
          {messages.map((message, index) => (
            <li key={messages.length - index}>{message}</li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
    </section>
  )
}
