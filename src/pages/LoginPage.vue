<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiClientError } from '@/api/http'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AlertBanner from '@/components/common/AlertBanner.vue'
import { useAuthStore } from '@/stores/auth'
import { hasMinLength, isValidEmail } from '@/utils/validation'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({
  email: '',
  password: '',
})

const errors = reactive({
  email: '',
  password: '',
})

const submitError = ref('')
const loading = ref(false)

function validateForm(): boolean {
  errors.email = ''
  errors.password = ''

  if (!isValidEmail(form.email)) {
    errors.email = 'Введите корректный email.'
  }

  if (!hasMinLength(form.password, 1)) {
    errors.password = 'Введите пароль.'
  }

  return !errors.email && !errors.password
}

function mapError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'UNAUTHORIZED') {
      return 'Неверный email или пароль.'
    }
    return error.message
  }
  return 'Не удалось выполнить вход. Попробуйте снова.'
}

async function onSubmit() {
  submitError.value = ''
  if (!validateForm()) {
    return
  }

  loading.value = true
  try {
    await authStore.login({
      email: form.email.trim(),
      password: form.password,
    })

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/tasks'
    await router.push(redirect)
  } catch (error) {
    submitError.value = mapError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-card card">
      <h1>Вход</h1>
      <p class="subtle">Управляйте задачами и следите за прогрессом команды.</p>

      <AlertBanner v-if="submitError" type="error" :message="submitError" />

      <form class="stack" @submit.prevent="onSubmit" data-testid="login-form">
        <BaseInput
          id="login-email"
          v-model="form.email"
          type="email"
          autocomplete="email"
          label="Email"
          placeholder="you@example.com"
          :error="errors.email"
          data-testid="login-email"
        />

        <BaseInput
          id="login-password"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          label="Пароль"
          placeholder="Минимум 8 символов"
          :error="errors.password"
          data-testid="login-password"
        />

        <BaseButton type="submit" :disabled="loading" block data-testid="login-submit">
          {{ loading ? 'Входим...' : 'Войти' }}
        </BaseButton>
      </form>

      <p class="auth-switch">
        Нет аккаунта?
        <RouterLink :to="{ name: 'register' }">Создать</RouterLink>
      </p>
    </div>
  </section>
</template>
