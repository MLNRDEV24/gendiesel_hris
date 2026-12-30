import { useQuery } from '@tanstack/react-query'
import { api } from '../../helpers/apiClient'

export interface CountByLabel {
  label: string
  count: number
}

export interface DashboardSummary {
  activeEmployees: number
  activeDepartments: number
  pendingManpowerForms: number
  employeesByDepartment: CountByLabel[]
  manpowerFormsByStatus: CountByLabel[]
  hiresByMonth: CountByLabel[]
}

export const useDashboardSummary = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardSummary>('/dashboard')).data,
  })
