<script setup lang="ts">
import { reactive, ref } from 'vue'

import { ApiClientError } from '@/api/http'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AlertBanner from '@/components/common/AlertBanner.vue'
import { useAuthStore } from '@/stores/auth'
import { hasMinLength } from '@/utils/validation'

const authStore = useAuthStore()

const form = reactive({
  currentPassword: '',
  newPassword: '',
})

const errors = reactive({
  currentPassword: '',
  newPassword: '',
})

const feedback = ref('')
const submitError = ref('')
const loading = ref(false)

function validate(): boolean {
  errors.currentPassword = ''
  errors.newPassword = ''

  if (!hasMinLength(form.currentPassword, 1)) {
    errors.currentPassword = 'Введите текущий пароль.'
  }

  if (!hasMinLength(form.newPassword, 8)) {
    errors.newPassword = 'Новый пароль должен быть не короче 8 символов.'
  }

  return !errors.currentPassword && !errors.newPassword
}

function mapError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'UNAUTHORIZED') {
      return 'Текущий пароль введен неверно.'
    }
    if (error.code === 'VALIDATION_ERROR') {
      return 'Проверьте корректность нового пароля.'
    }
    return error.message
  }

  return 'Не удалось изменить пароль.'
}

async function onSubmit() {
  feedback.value = ''
  submitError.value = ''

  if (!validate()) {
    return
  }

  loading.value = true

  try {
    await authStore.changePassword({
      current_password: form.currentPassword,
      new_password: form.newPassword,
    })

    feedback.value = 'Пароль успешно изменен.'
    form.currentPassword = ''
    form.newPassword = ''
  } catch (error) {
    submitError.value = mapError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page-stack" data-testid="change-password-page">
    <div>
      <h1>Смена пароля</h1>
      <p class="subtle">Для безопасности используйте уникальный длинный пароль.</p>
    </div>

    <section class="card">
      <AlertBanner v-if="feedback" type="success" :message="feedback" />
      <AlertBanner v-if="submitError" type="error" :message="submitError" />

      <form class="stack" @submit.prevent="onSubmit" data-testid="change-password-form">
        <BaseInput
          id="current-password"
          v-model="form.currentPassword"
          type="password"
          autocomplete="current-password"
          label="Текущий пароль"
          :error="errors.currentPassword"
          data-testid="current-password-input"
        />

        <BaseInput
          id="new-password"
          v-model="form.newPassword"
          type="password"
          autocomplete="new-password"
          label="Новый пароль"
          :error="errors.newPassword"
          data-testid="new-password-input"
        />

        <BaseButton type="submit" :disabled="loading" data-testid="change-password-submit">
          {{ loading ? 'Сохраняем...' : 'Обновить пароль' }}
        </BaseButton>
      </form>
    </section>
  </section>
</template>
