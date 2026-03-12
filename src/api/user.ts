import { apiRequest } from '@/api/http'
import type { ChangePasswordPayload, UpdateProfilePayload, UserProfile } from '@/types/auth'

export async function getMyProfile(): Promise<UserProfile> {
  const response = await apiRequest<UserProfile>('/users/me')
  return response.data as UserProfile
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  const response = await apiRequest<UserProfile>('/users/me', {
    method: 'PATCH',
    body: payload,
  })
  return response.data as UserProfile
}

export async function changeMyPassword(payload: ChangePasswordPayload): Promise<void> {
  await apiRequest<void>('/users/me/password', {
    method: 'PATCH',
    body: payload,
  })
}
