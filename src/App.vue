<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

function handleSessionExpired() {
  if (route.name === 'login' || route.name === 'register') {
    return
  }

  void router.push({
    name: 'login',
    query: {
      redirect: route.fullPath,
    },
  })
}

onMounted(() => {
  window.addEventListener('auth:session-expired', handleSessionExpired)
})

onBeforeUnmount(() => {
  window.removeEventListener('auth:session-expired', handleSessionExpired)
})
</script>

<template>
  <RouterView />
</template>
