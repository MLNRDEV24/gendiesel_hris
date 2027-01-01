import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import type { CurrentUser } from '../auth/api'

/** The signed-in account's details. Nothing here can be changed yet. */
export function SettingsPage({ user }: { user: CurrentUser }) {
  const details = [
    { label: 'Name', value: `${user.firstName} ${user.lastName}` },
    { label: 'Email', value: user.email },
    { label: 'Role', value: user.roles.join(', ') },
  ]

  return (
    <>
      <PageHeader label="Settings" />

      <Card title="Your account">
        <dl className="grid gap-4 sm:grid-cols-3">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground-1">{label}</dt>
              <dd className="break-words text-sm font-medium text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
