import axios from 'axios'

// The sign-in token is in an HttpOnly cookie, which the browser sends by itself.
export const api = axios.create({ baseURL: '/api' })
