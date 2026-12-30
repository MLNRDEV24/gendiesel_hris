import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { useEffect, useState } from 'react'
import { tokenStore } from '../../helpers/apiClient'

export function useNotifications() {
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  useEffect(() => {
    let disposed = false
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications', { accessTokenFactory: () => tokenStore.get() ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('ReceiveNotification', (message: string) =>
      setMessages((previous) => [message, ...previous]),
    )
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
  }, [])

  return { connected, messages }
}
