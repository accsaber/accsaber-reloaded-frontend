<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import { onUnmounted, ref } from 'vue'

const props = defineProps<{ value: string; label: string }>()

const emit = defineEmits<{ copied: [] }>()

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  await navigator.clipboard.writeText(props.value)
  copied.value = true
  emit('copied')
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1500)
}

onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <div class="copy-field">
    <code class="copy-field__value" :aria-label="label">{{ value }}</code>
    <BaseButton :class="{ confirm: copied }" :aria-label="`Copy ${label}`" @click="copy">
      <span class="copy-field__label">
        <span class="copy-field__sizer" aria-hidden="true">Copied</span>
        <Transition name="swap" mode="out-in">
          <span :key="String(copied)">{{ copied ? 'Copied' : 'Copy' }}</span>
        </Transition>
      </span>
    </BaseButton>
  </div>
</template>

<style scoped>
.copy-field {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.copy-field__value {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: var(--control-h);
  padding: var(--space-xs) var(--space-md);
  font-family: var(--font-code);
  font-size: var(--text-caption);
  color: var(--text-primary);
  background: var(--bg-base);
  border-radius: var(--radius-input);
  overflow-wrap: anywhere;
  user-select: all;
}

.copy-field__label {
  display: grid;
  justify-items: center;
}

.copy-field__label > * {
  grid-area: 1 / 1;
}

.copy-field__sizer {
  visibility: hidden;
}
</style>
