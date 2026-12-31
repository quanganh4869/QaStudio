export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1'

let accessTokenMemory: string | null = null

export function setAccessToken(token: string | null) {
  accessTokenMemory = token
}

export function getAccessToken(): string | null {
  return accessTokenMemory
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  message: string | null
  messageCode: number | null
  messageErrors: string[] | null
}

export class ApiError extends Error {
  status: number
  errors: string[] | null
  constructor(message: string, status: number, errors: string[] | null = null) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

async function rawFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<{ res: Response; body: ApiEnvelope<T> | null }> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessTokenMemory && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`)
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  })

  let body: ApiEnvelope<T> | null = null
  try {
    body = (await res.json()) as ApiEnvelope<T>
  } catch {
    body = null
  }
  return { res, body }
}

// Concurrent requests must share a single refresh because the cookie rotates.
let refreshing: Promise<boolean> | undefined

async function refresh() {
  const { res, body } = await rawFetch<{ accessToken: string }>('/auth/refresh', { method: 'POST' })
  setAccessToken(res.ok ? (body?.data?.accessToken ?? null) : null)
  return Boolean(accessTokenMemory)
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<T> {
  const previousToken = accessTokenMemory
  const { res, body } = await rawFetch<T>(path, init)

  if (
    res.status === 401 &&
    retryOnUnauthorized &&
    (path === '/auth/me' || path === '/auth/logout' || !path.startsWith('/auth/'))
  ) {
    if (previousToken === accessTokenMemory) {
      refreshing ??= refresh().finally(() => {
        refreshing = undefined
      })
      await refreshing
    }
    if (accessTokenMemory) return apiRequest<T>(path, init, false)
  }

  if (!res.ok || !body?.success) {
    const errMsg = body?.messageErrors?.join(' · ') || body?.message || `Request failed (${res.status})`
    throw new ApiError(errMsg, res.status, body?.messageErrors ?? null)
  }

  return body.data
}
