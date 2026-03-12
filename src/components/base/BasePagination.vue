<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  page: number
  limit: number
  total: number
}>()

const emit = defineEmits<{
  (event: 'change', page: number): void
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.limit)))

function goTo(page: number) {
  if (page < 1 || page > totalPages.value || page === props.page) {
    return
  }
  emit('change', page)
}
</script>

<template>
  <div class="pagination">
    <p class="pagination__meta">Всего: {{ total }}</p>
    <div class="pagination__controls">
      <button class="pagination__btn" :disabled="page <= 1" @click="goTo(page - 1)">Назад</button>
      <span class="pagination__page">{{ page }} / {{ totalPages }}</span>
      <button class="pagination__btn" :disabled="page >= totalPages" @click="goTo(page + 1)">
        Далее
      </button>
    </div>
  </div>
</template>
