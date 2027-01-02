import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Button } from './components/Button'
import { Alert, Spinner } from './components/Feedback'
import type { CurrentUser } from './features/auth/api'
import { useAuth } from './features/auth/useAuth'
import { AuditLogsSection } from './features/auditLogs/AuditLogsSection'
import { LoginView } from './features/auth/LoginView'
import { DepartmentCreateView } from './features/departments/DepartmentCreateView'
import { DepartmentsSection } from './features/departments/DepartmentsSection'
import { EmployeeAccountView } from './features/employees/EmployeeAccountView'
import { EmployeeCreateView } from './features/employees/EmployeeCreateView'
import { EmployeesSection } from './features/employees/EmployeesSection'
import { HelpPage } from './features/help/HelpPage'
import { AppLayout } from './features/layout/AppLayout'
import { LeaveBalanceCreateView } from './features/leaveBalances/LeaveBalanceCreateView'
import { LeaveBalancesSection } from './features/leaveBalances/LeaveBalancesSection'
import { LeaveRequestCreateView } from './features/leaveRequests/LeaveRequestCreateView'
import { LeaveRequestsSection } from './features/leaveRequests/LeaveRequestsSection'
import { LeaveTypeCreateView } from './features/leaveTypes/LeaveTypeCreateView'
import { LeaveTypesSection } from './features/leaveTypes/LeaveTypesSection'
import { PositionCreateView } from './features/positions/PositionCreateView'
import { PositionsSection } from './features/positions/PositionsSection'
import { ManpowerFormCreateView } from './features/manpowerForms/ManpowerFormCreateView'
import { ManpowerFormsSection } from './features/manpowerForms/ManpowerFormsSection'
import { useNotifications, useSavedNotifications } from './features/notifications/useNotifications'
import { OnboardingCreateView } from './features/onboardings/OnboardingCreateView'
import { OnboardingsSection } from './features/onboardings/OnboardingsSection'
import { PagesSection } from './features/pages/PagesSection'
import { useRecordPageViews } from './features/pages/useRecordPageViews'
import { RoleCreateView } from './features/roles/RoleCreateView'
import { RolesSection } from './features/roles/RolesSection'
import { SettingsPage } from './features/settings/SettingsPage'

// The chart library is large, so it is only downloaded with the dashboard.
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)

/** Holds the live connection, so it stays open while moving between pages. */
function SignedIn({ user, onSignOut }: { user: CurrentUser; onSignOut: () => void }) {
  const { connected, messages } = useNotifications()
  const saved = useSavedNotifications()
  const unread = saved.data?.filter((n) => !n.isRead).length ?? 0
  useRecordPageViews()
  const isAdmin = user.roles.includes('Admin')
  const canManage = isAdmin || user.roles.includes('HR')
  const canRequest = canManage || user.roles.includes('Manager')
  const isHr = user.roles.includes('HR')

  return (
    <AppLayout user={user} canManage={canManage} canRequest={canRequest} isAdmin={isAdmin} connected={connected} notifications={messages.length + unread} onSignOut={onSignOut}>
      <Suspense fallback={<Spinner label="Loading…" />}>
        <Routes>
          <Route index element={<DashboardPage canManage={canManage} canFileLeave={user.employeeId !== null} messages={messages} />} />
          <Route path="help" element={<HelpPage canManage={canManage} canRequest={canRequest} />} />
          <Route path="settings" element={<SettingsPage user={user} />} />
          <Route path="departments" element={<DepartmentsSection canManage={canManage} />} />
          <Route path="positions" element={<PositionsSection canManage={canManage} />} />
          <Route path="leave-types" element={<LeaveTypesSection canManage={canManage} />} />
          <Route path="onboarding" element={<OnboardingsSection canManage={canManage} />} />
          <Route path="leave-requests" element={<LeaveRequestsSection canManage={canManage} employeeId={user.employeeId} />} />
          <Route path="leave-requests/new" element={<LeaveRequestCreateView canManage={canManage} />} />
          <Route path="leave-requests/:id/edit" element={<LeaveRequestCreateView canManage={canManage} />} />
          <Route path="leave-balances" element={<LeaveBalancesSection canManage={canManage} />} />
          {canManage && (
            <>
              <Route path="leave-balances/new" element={<LeaveBalanceCreateView />} />
              <Route path="leave-balances/:id/edit" element={<LeaveBalanceCreateView />} />
              <Route path="onboarding/new" element={<OnboardingCreateView />} />
              <Route path="onboarding/:id/edit" element={<OnboardingCreateView />} />
              <Route path="departments/new" element={<DepartmentCreateView />} />
              <Route path="departments/:id/edit" element={<DepartmentCreateView />} />
              <Route path="positions/new" element={<PositionCreateView />} />
              <Route path="positions/:id/edit" element={<PositionCreateView />} />
              <Route path="leave-types/new" element={<LeaveTypeCreateView />} />
              <Route path="leave-types/:id/edit" element={<LeaveTypeCreateView />} />
              <Route path="employees" element={<EmployeesSection isAdmin={isAdmin} />} />
              <Route path="employees/new" element={<EmployeeCreateView isAdmin={isAdmin} />} />
              <Route path="employees/:id/edit" element={<EmployeeCreateView isAdmin={isAdmin} />} />
            </>
          )}
          {canRequest && (
            <>
              <Route path="manpower-forms" element={<ManpowerFormsSection isHr={isHr} />} />
              <Route path="manpower-forms/new" element={<ManpowerFormCreateView isHr={isHr} />} />
              <Route path="manpower-forms/:id/edit" element={<ManpowerFormCreateView isHr={isHr} />} />
            </>
          )}
          {isAdmin && (
            <>
              <Route path="audit-logs" element={<AuditLogsSection />} />
              <Route path="page-views" element={<PagesSection />} />
              <Route path="roles" element={<RolesSection />} />
              <Route path="roles/new" element={<RoleCreateView />} />
              <Route path="roles/:id/edit" element={<RoleCreateView />} />
              <Route path="employees/:id/account" element={<EmployeeAccountView />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppLayout>
  )
}

export default function App() {
  const { me, signIn, signOut } = useAuth()

  if (me.isPending) return <Spinner label="Loading…" />

  if (me.isError) {
    return (
      <main className="mx-auto flex max-w-sm flex-col gap-4 px-4 py-20">
        <Alert>Your session could not be loaded.</Alert>
        <Button onClick={signOut}>Back to sign in</Button>
      </main>
    )
  }

  if (!me.data) return <LoginView signIn={signIn} />

  return <SignedIn user={me.data} onSignOut={signOut} />
}
