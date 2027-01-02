import { api } from '../../helpers/apiClient'

export interface Notification {
  id: string
  message: string
  leaveRequestFormId: string | null
  isRead: boolean
  dateCreated: string
}

export const getNotifications = async () => (await api.get<Notification[]>('/notifications')).data

export const markNotificationsRead = async () => {
  await api.post('/notifications/read')
}
