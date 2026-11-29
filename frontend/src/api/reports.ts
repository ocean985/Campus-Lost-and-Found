import type { Report, ReportFilters, ReportInput } from '../types'
import { ApiError } from './errors'
import { mockApi } from './mock'

export { ApiError }

// One place that does fetch + error handling for every endpoint.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch {
    throw new ApiError(0, 'Can’t reach the server. Is the backend running on port 5000?')
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    // Flask sends { "error": "...", "details": { field: message } } for 400s
    const message = body?.error ?? body?.message ?? `Request failed (${res.status})`
    throw new ApiError(res.status, String(message), body?.details ?? {})
  }
  return body as T
}

const httpApi = {
  list(filters: ReportFilters = {}): Promise<Report[]> {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    const qs = params.toString()
    return request(`/api/reports${qs ? `?${qs}` : ''}`)
  },
  get(id: number): Promise<Report> {
    return request(`/api/reports/${id}`)
  },
  create(input: ReportInput): Promise<Report> {
    return request('/api/reports', { method: 'POST', body: JSON.stringify(input) })
  },
  update(id: number, input: ReportInput): Promise<Report> {
    return request(`/api/reports/${id}`, { method: 'PUT', body: JSON.stringify(input) })
  },
  claim(id: number): Promise<Report> {
    return request(`/api/reports/${id}/claim`, { method: 'PATCH' })
  },
  remove(id: number): Promise<{ message: string }> {
    return request(`/api/reports/${id}`, { method: 'DELETE' })
  },
}

export type ReportsApi = typeof httpApi

// `npm run dev:mock` swaps in an in-memory fake so the UI can be worked on without the backend.
export const api: ReportsApi = import.meta.env.VITE_USE_MOCK === 'true' ? mockApi : httpApi
