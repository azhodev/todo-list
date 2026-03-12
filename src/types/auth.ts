export interface TokenPair {
  access_token: string
  refresh_token: string
}

export interface UserProfile {
  id: string
  email: string
  name: string | null
  role: string
  is_active: boolean
  created_at: string
}

export interface RegisterPayload {
  email: string
  password: string
  name?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RefreshPayload {
  refresh_token: string
}

export interface UpdateProfilePayload {
  name?: string
}

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
}
