<script setup lang="ts">
defineProps<{
  type?: 'error' | 'success' | 'info'
  message: string
}>()
</script>

<template>
  <div class="alert-banner" :class="`alert-banner--${type ?? 'info'}`">
    {{ message }}
  </div>
</template>
