import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getCurrentUser, login } from './api'
import { logout } from './logoutService'
import { tokenStore } from '../../helpers/apiClient'

export function useAuth() {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(tokenStore.get)

  const me = useQuery({
    queryKey: ['me', token],
    queryFn: getCurrentUser,
    enabled: token !== null,
    retry: false,
  })

  const signIn = useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      tokenStore.set(result.token)
      setToken(result.token)
    },
  })

  const signOut = () => {
    logout(queryClient)
    setToken(null)
    signIn.reset()
  }

  return { token, me, signIn, signOut }
}
