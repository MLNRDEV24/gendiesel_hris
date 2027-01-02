import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getNotifications, markNotificationsRead } from './api'

/** The notifications kept for this account until they are read. */
export const useSavedNotifications = () => useQuery({ queryKey: ['notifications'], queryFn: getNotifications })

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

/** The live connection: messages that arrive while signed in. */
export function useNotifications() {
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  useEffect(() => {
    let disposed = false
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications')
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('ReceiveNotification', (message: string) =>
      setMessages((previous) => [message, ...previous]),
    )
    // A saved one is fetched from the API, along with the list it is about.
    connection.on('NotificationSaved', () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      void queryClient.invalidateQueries({ queryKey: ['leaveRequests'] })
    })
    connection.onreconnecting(() => setConnected(false))
    connection.onreconnected(() => setConnected(true))
    connection.onclose(() => setConnected(false))

    const started = connection
      .start()
      .then(() => {
        if (!disposed) setConnected(true)
      })
      .catch((error: unknown) => {
        if (!disposed) console.error('SignalR connection failed', error)
      })

    return () => {
      disposed = true
      void started.finally(() => connection.stop())
    }
  }, [queryClient])

  return { connected, messages }
}
