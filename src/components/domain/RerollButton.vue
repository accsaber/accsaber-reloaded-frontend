<script setup lang="ts">
import IconButton from '@/components/common/IconButton.vue'
import type { RerollStep } from '@/composables/useMissionRerolls'
import { ref, watch } from 'vue'

const props = defineProps<{
  name: string
  step: RerollStep
}>()

const spinning = ref(false)

watch(() => props.step, (step) => {
  if (step === 'rolling') spinning.value = true
})
</script>

<template>
  <IconButton :label="`Reroll ${name}`" class="reroll-button" :disabled="step === 'blocked'" :inert="step === 'hidden'"
    :aria-expanded="step === 'asking'">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" :class="{ 'reroll-button__spin': spinning }"
      @animationiteration="spinning = step === 'rolling'">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" />
    </svg>
  </IconButton>
</template>

<style scoped>
.reroll-button {
  margin-block: -5px;
}

.reroll-button[inert] {
  opacity: 0;
}

.reroll-button[aria-expanded='true'] {
  color: var(--text-primary);
}

.reroll-button__spin {
  animation: spin var(--dur-spin) linear infinite;
}
</style>
