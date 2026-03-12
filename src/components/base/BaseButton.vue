<script setup lang="ts">
defineProps<{
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  disabled?: boolean
  block?: boolean
}>()
</script>

<template>
  <button
    :type="type ?? 'button'"
    :disabled="disabled"
    class="base-button"
    :class="[
      `base-button--${variant ?? 'primary'}`,
      `base-button--${size ?? 'md'}`,
      { 'base-button--block': block },
    ]"
  >
    <slot />
  </button>
</template>
