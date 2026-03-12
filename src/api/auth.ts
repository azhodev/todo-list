import { apiRequest } from '@/api/http'
import type { LoginPayload, RefreshPayload, RegisterPayload, TokenPair } from '@/types/auth'

export async function register(payload: RegisterPayload): Promise<TokenPair> {
  const response = await apiRequest<TokenPair>('/auth/register', {
    method: 'POST',
    auth: false,
    body: payload,
  })
  return response.data as TokenPair
}

export async function login(payload: LoginPayload): Promise<TokenPair> {
  const response = await apiRequest<TokenPair>('/auth/login', {
    method: 'POST',
    auth: false,
    body: payload,
  })
  return response.data as TokenPair
}

export async function refresh(payload: RefreshPayload): Promise<TokenPair> {
  const response = await apiRequest<TokenPair>('/auth/refresh', {
    method: 'POST',
    auth: false,
    body: payload,
    retryOnUnauthorized: false,
  })
  return response.data as TokenPair
}

export async function logout(): Promise<void> {
  await apiRequest<void>('/auth/logout', {
    method: 'POST',
    auth: true,
  })
}
