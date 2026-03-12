import { defineStore } from 'pinia'

import * as authApi from '@/api/auth'
import * as userApi from '@/api/user'
import { clearStoredSession, storeTokens } from '@/api/http'
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/constants/storage'
import type {
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  TokenPair,
  UpdateProfilePayload,
  UserProfile,
} from '@/types/auth'

let initPromise: Promise<void> | null = null
let listenersAttached = false

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: null as string | null,
    refreshToken: null as string | null,
    profile: null as UserProfile | null,
    initialized: false,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.accessToken && state.refreshToken),
    role: (state) => state.profile?.role ?? null,
  },

  actions: {
    attachSessionListeners() {
      if (listenersAttached || typeof window === 'undefined') {
        return
      }

      window.addEventListener('auth:tokens-updated', () => {
        this.syncTokensFromStorage()
      })

      window.addEventListener('auth:session-expired', () => {
        this.accessToken = null
        this.refreshToken = null
        this.profile = null
      })

      listenersAttached = true
    },

    syncTokensFromStorage() {
      if (typeof window === 'undefined') {
        return
      }

      this.accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
      this.refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    },

    setTokens(tokens: TokenPair) {
      this.accessToken = tokens.access_token
      this.refreshToken = tokens.refresh_token
      storeTokens(tokens)
    },

    clearSession(notify = true) {
      this.accessToken = null
      this.refreshToken = null
      this.profile = null
      clearStoredSession(notify)
    },

    async initialize() {
      if (this.initialized) {
        return
      }

      this.attachSessionListeners()

      if (initPromise) {
        return initPromise
      }

      initPromise = (async () => {
        this.syncTokensFromStorage()

        if (this.isAuthenticated) {
          try {
            await this.fetchProfile()
          } catch {
            this.clearSession(false)
          }
        }

        this.initialized = true
      })()

      try {
        await initPromise
      } finally {
        initPromise = null
      }
    },

    async register(payload: RegisterPayload) {
      const tokens = await authApi.register(payload)
      this.setTokens(tokens)
      await this.fetchProfile()
    },

    async login(payload: LoginPayload) {
      const tokens = await authApi.login(payload)
      this.setTokens(tokens)
      await this.fetchProfile()
    },

    async refresh() {
      if (!this.refreshToken) {
        throw new Error('refresh token missing')
      }
      const tokens = await authApi.refresh({ refresh_token: this.refreshToken })
      this.setTokens(tokens)
      return tokens
    },

    async fetchProfile() {
      const profile = await userApi.getMyProfile()
      this.profile = profile
      return profile
    },

    async updateProfile(payload: UpdateProfilePayload) {
      const profile = await userApi.updateMyProfile(payload)
      this.profile = profile
      return profile
    },

    async changePassword(payload: ChangePasswordPayload) {
      await userApi.changeMyPassword(payload)
    },

    async logout() {
      try {
        await authApi.logout()
      } finally {
        this.clearSession(false)
      }
    },
  },
})
