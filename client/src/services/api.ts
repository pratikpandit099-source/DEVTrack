import axios from 'axios'

function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '')
  if (!trimmed) return '/api'
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL)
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
      return 'Cannot reach the DevTrack backend server. It may be starting up — please retry in a few seconds.'
    }
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}
