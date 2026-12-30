import { isAxiosError } from 'axios'

/** The API's problem-details message when there is one. */
export function errorMessage(error: unknown) {
  if (isAxiosError<{ detail?: string }>(error) && error.response?.data?.detail) {
    return error.response.data.detail
  }
  return 'Something went wrong. Please try again.'
}
