import type { QueryClient } from '@tanstack/react-query'
import { tokenStore } from '../../helpers/apiClient'

/** Forgets the sign-in token and everything fetched with it. */
export function logout(queryClient: QueryClient) {
  tokenStore.clear()
  queryClient.clear()
}
