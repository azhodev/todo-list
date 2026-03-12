<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import BaseButton from '@/components/base/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const loggingOut = ref(false)

const userBadge = computed(() => {
  if (!authStore.profile) {
    return ''
  }

  const role = authStore.profile.role.toUpperCase()
  return `${authStore.profile.email} · ${role}`
})

async function onLogout() {
  loggingOut.value = true
  try {
    await authStore.logout()
    await router.push({ name: 'login' })
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <RouterLink class="brand" :to="{ name: 'tasks' }">PulseTasks</RouterLink>

      <nav class="nav-links">
        <RouterLink :to="{ name: 'tasks' }">Задачи</RouterLink>
        <RouterLink :to="{ name: 'profile' }">Профиль</RouterLink>
        <RouterLink :to="{ name: 'profile-password' }">Пароль</RouterLink>
      </nav>

      <div class="header-actions">
        <p class="user-badge">{{ userBadge }}</p>
        <BaseButton variant="ghost" :disabled="loggingOut" @click="onLogout" data-testid="logout-button">
          Выйти
        </BaseButton>
      </div>
    </header>

    <main class="app-main">
      <RouterView />
    </main>
  </div>
</template>
