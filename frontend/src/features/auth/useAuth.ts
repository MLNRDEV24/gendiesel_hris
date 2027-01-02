import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCurrentUser, login } from './api'
import { logout } from './logoutService'

export function useAuth() {
  const queryClient = useQueryClient()

  const me = useQuery({ queryKey: ['me'], queryFn: getCurrentUser, retry: false })

  const signIn = useMutation({
    mutationFn: login,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  })

  const signOut = () => {
    logout(queryClient)
      .then(() => signIn.reset())
      // The cookie is still there, so saying "signed out" would be wrong.
      .catch(() => window.alert('Could not sign out. Check your connection and try again.'))
  }

  return { me, signIn, signOut }
}
