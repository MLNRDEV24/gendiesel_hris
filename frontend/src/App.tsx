import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Button } from './components/Button'
import { Alert, Spinner } from './components/Feedback'
import type { CurrentUser } from './features/auth/api'
import { useAuth } from './features/auth/useAuth'
import { LoginPage } from './features/auth/LoginPage'
import { DepartmentCreateView } from './features/departments/DepartmentCreateView'
import { DepartmentsSection } from './features/departments/DepartmentsSection'
import { EmployeeCreateView } from './features/employees/EmployeeCreateView'
import { EmployeesSection } from './features/employees/EmployeesSection'
import { AppLayout } from './features/layout/AppLayout'
import { PositionCreateView } from './features/positions/PositionCreateView'
import { PositionsSection } from './features/positions/PositionsSection'
import { ManpowerFormCreateView } from './features/manpowerForms/ManpowerFormCreateView'
import { ManpowerFormsSection } from './features/manpowerForms/ManpowerFormsSection'
import { useNotifications } from './features/notifications/useNotifications'

// The chart library is large, so it is only downloaded with the dashboard.
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)

/** Holds the live connection, so it stays open while moving between pages. */
function SignedIn({ user, onSignOut }: { user: CurrentUser; onSignOut: () => void }) {
  const { connected, messages } = useNotifications()
  const canManage = user.roles.some((role) => role === 'Admin' || role === 'HR')

  return (
    <AppLayout user={user} canManage={canManage} connected={connected} onSignOut={onSignOut}>
      <Suspense fallback={<Spinner label="Loading…" />}>
        <Routes>
          <Route index element={<DashboardPage canManage={canManage} messages={messages} />} />
          <Route path="departments" element={<DepartmentsSection canManage={canManage} />} />
          <Route path="positions" element={<PositionsSection canManage={canManage} />} />
          {canManage && (
            <>
              <Route path="departments/new" element={<DepartmentCreateView />} />
              <Route path="departments/:id/edit" element={<DepartmentCreateView />} />
              <Route path="positions/new" element={<PositionCreateView />} />
              <Route path="positions/:id/edit" element={<PositionCreateView />} />
              <Route path="employees" element={<EmployeesSection />} />
              <Route path="employees/new" element={<EmployeeCreateView />} />
              <Route path="employees/:id/edit" element={<EmployeeCreateView />} />
              <Route path="manpower-forms" element={<ManpowerFormsSection />} />
              <Route path="manpower-forms/new" element={<ManpowerFormCreateView />} />
              <Route path="manpower-forms/:id/edit" element={<ManpowerFormCreateView />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppLayout>
  )
}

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

  return <SignedIn user={me.data} onSignOut={signOut} />
}
