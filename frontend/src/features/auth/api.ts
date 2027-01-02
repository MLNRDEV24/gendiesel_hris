import { api } from '../../helpers/apiClient'

export interface Credentials {
  email: string
  password: string
}

export interface CurrentUser {
  id: string
  email: string
  firstName: string
  lastName: string
  roles: string[]
  /** Their employee record, if the account has one. */
  employeeId: string | null
}

export const login = async (credentials: Credentials) => {
  await api.post('/auth/login', credentials)
}

export const logoutSession = async () => {
  await api.post('/auth/logout')
}

/** Null when nobody is signed in. */
export const getCurrentUser = async () => {
  const response = await api.get<CurrentUser>('/auth/me', {
    validateStatus: (status) => status === 200 || status === 401,
  })
  return response.status === 200 ? response.data : null
}
