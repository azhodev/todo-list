<script setup lang="ts">
import { reactive, ref } from 'vue'

import { ApiClientError } from '@/api/http'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AlertBanner from '@/components/common/AlertBanner.vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const form = reactive({
  name: authStore.profile?.name ?? '',
})

const feedback = ref('')
const errorMessage = ref('')
const loading = ref(false)

function mapError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'VALIDATION_ERROR') {
      return 'Имя должно содержать от 1 до 255 символов.'
    }
    return error.message
  }

  return 'Не удалось обновить профиль.'
}

async function onSubmit() {
  feedback.value = ''
  errorMessage.value = ''

  loading.value = true

  try {
    await authStore.updateProfile({
      name: form.name.trim() || undefined,
    })

    feedback.value = 'Профиль успешно обновлен.'
  } catch (error) {
    errorMessage.value = mapError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page-stack" data-testid="profile-page">
    <div>
      <h1>Профиль</h1>
      <p class="subtle">Управляйте персональными данными и проверяйте роль аккаунта.</p>
    </div>

    <section class="card profile-grid">
      <div>
        <p class="profile-label">Email</p>
        <p class="profile-value">{{ authStore.profile?.email }}</p>
      </div>
      <div>
        <p class="profile-label">Роль</p>
        <p class="profile-value">{{ authStore.profile?.role }}</p>
      </div>
      <div>
        <p class="profile-label">Создан</p>
        <p class="profile-value">
          {{ authStore.profile?.created_at ? new Date(authStore.profile.created_at).toLocaleString('ru-RU') : '—' }}
        </p>
      </div>
      <div>
        <p class="profile-label">Статус</p>
        <p class="profile-value">{{ authStore.profile?.is_active ? 'Активен' : 'Отключен' }}</p>
      </div>
    </section>

    <section class="card">
      <h2>Обновить имя</h2>

      <AlertBanner v-if="feedback" type="success" :message="feedback" />
      <AlertBanner v-if="errorMessage" type="error" :message="errorMessage" />

      <form class="stack" @submit.prevent="onSubmit">
        <BaseInput
          id="profile-name"
          v-model="form.name"
          label="Имя"
          placeholder="Введите имя"
          data-testid="profile-name-input"
        />

        <BaseButton type="submit" :disabled="loading" data-testid="profile-save-button">
          {{ loading ? 'Сохраняем...' : 'Сохранить' }}
        </BaseButton>
      </form>
    </section>
  </section>
</template>
