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
  name: '',
  email: '',
  password: '',
})

const errors = reactive({
  name: '',
  email: '',
  password: '',
})

const submitError = ref('')
const loading = ref(false)

function validateForm(): boolean {
  errors.name = ''
  errors.email = ''
  errors.password = ''

  if (form.name.trim().length > 0 && form.name.trim().length > 255) {
    errors.name = 'Имя должно быть короче 255 символов.'
  }

  if (!isValidEmail(form.email)) {
    errors.email = 'Введите корректный email.'
  }

  if (!hasMinLength(form.password, 8)) {
    errors.password = 'Пароль должен содержать минимум 8 символов.'
  }

  return !errors.name && !errors.email && !errors.password
}

function mapError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'CONFLICT') {
      return 'Пользователь с таким email уже зарегистрирован.'
    }
    if (error.code === 'VALIDATION_ERROR') {
      return 'Проверьте корректность введенных данных.'
    }
    return error.message
  }

  return 'Не удалось зарегистрироваться. Попробуйте снова.'
}

async function onSubmit() {
  submitError.value = ''

  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    await authStore.register({
      email: form.email.trim(),
      password: form.password,
      name: form.name.trim() || undefined,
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
      <h1>Регистрация</h1>
      <p class="subtle">Создайте аккаунт и начните управлять задачами.</p>

      <AlertBanner v-if="submitError" type="error" :message="submitError" />

      <form class="stack" @submit.prevent="onSubmit" data-testid="register-form">
        <BaseInput
          id="register-name"
          v-model="form.name"
          autocomplete="name"
          label="Имя"
          placeholder="Как к вам обращаться"
          :error="errors.name"
          data-testid="register-name"
        />

        <BaseInput
          id="register-email"
          v-model="form.email"
          type="email"
          autocomplete="email"
          label="Email"
          placeholder="you@example.com"
          :error="errors.email"
          data-testid="register-email"
        />

        <BaseInput
          id="register-password"
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          label="Пароль"
          placeholder="Минимум 8 символов"
          :error="errors.password"
          data-testid="register-password"
        />

        <BaseButton type="submit" :disabled="loading" block data-testid="register-submit">
          {{ loading ? 'Создаем...' : 'Зарегистрироваться' }}
        </BaseButton>
      </form>

      <p class="auth-switch">
        Уже есть аккаунт?
        <RouterLink :to="{ name: 'login' }">Войти</RouterLink>
      </p>
    </div>
  </section>
</template>
