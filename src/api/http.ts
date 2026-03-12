import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/constants/storage'
import type { ApiErrorPayload, ApiFailureResponse, ApiResponse, ApiSuccessResponse } from '@/types/api'
import type { TokenPair } from '@/types/auth'

const DEFAULT_API_BASE_URL = 'https://rust-app.tpfxd7.easypanel.host'
const API_PREFIX = '/api/v1'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/+$/, '')

let refreshPromise: Promise<boolean> | null = null

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  query?: Record<string, string | number | null | undefined>
  auth?: boolean
  retryOnUnauthorized?: boolean
}

export class ApiClientError extends Error {
  status: number
  code: string

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message)
    this.status = status
    this.code = payload.code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function isApiFailure(value: unknown): value is ApiFailureResponse {
  return (
    isRecord(value) &&
    value.success === false &&
    isRecord(value.error) &&
    typeof value.error.code === 'string' &&
    typeof value.error.message === 'string'
  )
}

function isApiSuccess<T>(value: unknown): value is ApiSuccessResponse<T> {
  return isRecord(value) && value.success === true
}

function buildUrl(path: string, query?: Record<string, string | number | null | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const fullPath = normalizedPath.startsWith(API_PREFIX)
    ? normalizedPath
    : `${API_PREFIX}${normalizedPath}`

  const url = new URL(`${API_BASE_URL}${fullPath}`)

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        return
      }
      url.searchParams.set(key, String(value))
    })
  }

  return url.toString()
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

function getRefreshToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function storeTokens(pair: TokenPair): void {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, pair.access_token)
  localStorage.setItem(REFRESH_TOKEN_KEY, pair.refresh_token)
  window.dispatchEvent(new CustomEvent('auth:tokens-updated', { detail: pair }))
}

export function clearStoredSession(notify = true): void {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)

  if (notify) {
    window.dispatchEvent(new CustomEvent('auth:session-expired'))
  }
}

async function parseJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type')
  if (!contentType?.includes('application/json')) {
    return null
  }

  try {
    return (await response.json()) as ApiResponse<unknown>
  } catch {
    return null
  }
}

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearStoredSession()
      return false
    }

    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })

      const payload = await parseJson(response)

      if (!response.ok || !isApiSuccess<TokenPair>(payload) || !payload.data) {
        clearStoredSession()
        return false
      }

      storeTokens(payload.data)
      return true
    } catch {
      clearStoredSession()
      return false
    }
  })()

  const refreshed = await refreshPromise
  refreshPromise = null
  return refreshed
}

function toApiError(status: number, payload: unknown): ApiClientError {
  if (isApiFailure(payload)) {
    return new ApiClientError(status, payload.error)
  }

  let message = 'Запрос не выполнен.'

  if (status === 401) {
    message = 'Сессия истекла. Выполните вход снова.'
  } else if (status === 403) {
    message = 'Недостаточно прав для выполнения операции.'
  } else if (status === 404) {
    message = 'Ресурс не найден.'
  } else if (status >= 500) {
    message = 'Ошибка сервера. Попробуйте позже.'
  }

  return new ApiClientError(status, {
    code: 'HTTP_ERROR',
    message,
  })
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}) {
  const {
    body,
    headers,
    query,
    auth = true,
    retryOnUnauthorized = true,
    ...requestInit
  } = options

  const requestHeaders = new Headers(headers)

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  if (auth) {
    const accessToken = getAccessToken()
    if (accessToken) {
      requestHeaders.set('Authorization', `Bearer ${accessToken}`)
    }
  }

  const response = await fetch(buildUrl(path, query), {
    ...requestInit,
    headers: requestHeaders,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  })

  if (response.status === 401 && auth && retryOnUnauthorized && !path.endsWith('/auth/refresh')) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      return apiRequest<T>(path, {
        ...options,
        retryOnUnauthorized: false,
      })
    }
  }

  if (response.status === 204) {
    return { success: true } as ApiSuccessResponse<T>
  }

  const payload = await parseJson(response)

  if (!response.ok) {
    throw toApiError(response.status, payload)
  }

  if (!isApiSuccess<T>(payload)) {
    throw toApiError(response.status, payload)
  }

  return payload
}

export function getApiBaseUrl(): string {
  return API_BASE_URL
}
