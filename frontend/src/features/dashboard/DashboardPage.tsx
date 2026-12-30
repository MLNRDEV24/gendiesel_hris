import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Badge } from '../../components/Feedback'
import type { CurrentUser } from '../auth/api'
import { DepartmentsSection } from '../departments/DepartmentsSection'
import { EmployeesSection } from '../employees/EmployeesSection'
import { ManpowerFormsSection } from '../manpowerForms/ManpowerFormsSection'
import { useNotifications } from '../notifications/useNotifications'

export function DashboardPage({ user, onSignOut }: { user: CurrentUser; onSignOut: () => void }) {
  const { connected, messages } = useNotifications()
  const canManage = user.roles.some((role) => role === 'Admin' || role === 'HR')

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-card-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-xl font-semibold text-foreground">Gendiesel HRIS</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Badge tone={connected ? 'success' : 'neutral'}>
              Live updates {connected ? 'on' : 'off'}
            </Badge>
            <span className="text-foreground">
              {user.firstName} {user.lastName} ({user.roles.join(', ')})
            </span>
            <Button variant="secondary" size="sm" onClick={onSignOut}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
        <Card title="Notifications">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground-1">None yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-card-divider">
              {messages.map((message, index) => (
                <li key={messages.length - index} className="py-2 text-sm text-foreground">{message}</li>
              ))}
            </ul>
          )}
        </Card>

        {canManage && <EmployeesSection />}
        <DepartmentsSection canManage={canManage} />
        {canManage && <ManpowerFormsSection />}
      </main>
    </>
  )
}
