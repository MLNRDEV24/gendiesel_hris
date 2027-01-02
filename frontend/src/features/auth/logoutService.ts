import type { QueryClient } from '@tanstack/react-query'
import { logoutSession } from './api'

/** Ends the session and forgets everything fetched with it. */
export async function logout(queryClient: QueryClient) {
  await logoutSession()
  // Shows the sign-in page first, so nothing on screen asks for the data again.
  queryClient.setQueryData(['me'], null)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
}
