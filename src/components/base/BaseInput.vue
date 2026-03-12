<script setup lang="ts">
const props = defineProps<{
  modelValue: string
  label?: string
  placeholder?: string
  type?: string
  name?: string
  id?: string
  error?: string
  disabled?: boolean
  autocomplete?: string
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>

<template>
  <label class="field" :for="props.id">
    <span v-if="props.label" class="field__label">{{ props.label }}</span>
    <input
      class="field__input"
      :class="{ 'field__input--error': props.error }"
      :id="props.id"
      :name="props.name"
      :value="props.modelValue"
      :type="props.type ?? 'text'"
      :placeholder="props.placeholder"
      :disabled="props.disabled"
      :autocomplete="props.autocomplete"
      @input="onInput"
    />
    <span v-if="props.error" class="field__error">{{ props.error }}</span>
  </label>
</template>
