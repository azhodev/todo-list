<script setup lang="ts">
interface SelectOption {
  value: string
  label: string
}

const props = defineProps<{
  modelValue: string
  label?: string
  id?: string
  options: SelectOption[]
  error?: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

function onChange(event: Event) {
  const target = event.target as HTMLSelectElement
  emit('update:modelValue', target.value)
}
</script>

<template>
  <label class="field" :for="props.id">
    <span v-if="props.label" class="field__label">{{ props.label }}</span>
    <select
      class="field__input"
      :class="{ 'field__input--error': props.error }"
      :id="props.id"
      :value="props.modelValue"
      :disabled="props.disabled"
      @change="onChange"
    >
      <option v-for="option in props.options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
    <span v-if="props.error" class="field__error">{{ props.error }}</span>
  </label>
</template>
