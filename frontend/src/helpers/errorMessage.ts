import { isAxiosError } from 'axios'

interface ProblemDetails {
  detail?: string
  errors?: Record<string, string[]>
}

/** The API's validation or problem-details message when there is one. */
export function errorMessage(error: unknown) {
  if (isAxiosError<ProblemDetails>(error)) {
    const { detail, errors } = error.response?.data ?? {}
    const invalid = Object.values(errors ?? {}).flat()
    if (invalid.length > 0) return invalid.join(' ')
    if (detail) return detail
  }
  return 'Something went wrong. Please try again.'
}
