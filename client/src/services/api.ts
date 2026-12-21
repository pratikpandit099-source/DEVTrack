import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
export const TOKEN_STORAGE_KEY = 'devtrack_token'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiErrorMessage(err: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: { field?: string; message?: string }[] }
      | undefined
    if (data?.errors && data.errors.length > 0 && data.errors[0].message) {
      return data.errors[0].message
    }
    if (data?.message) return data.message
    if (err.code === 'ERR_NETWORK') {
      return 'Cannot reach the DevTrack backend server. Make sure it is running on port 5000.'
    }
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}
