import { api } from '../../helpers/apiClient'

export interface Credentials {
  email: string
  password: string
}

export interface AccessToken {
  token: string
  expiresAtUtc: string
}

export interface CurrentUser {
  id: string
  email: string
  firstName: string
  lastName: string
  roles: string[]
}

export const login = async (credentials: Credentials) =>
  (await api.post<AccessToken>('/auth/login', credentials)).data

export const getCurrentUser = async () => (await api.get<CurrentUser>('/auth/me')).data
