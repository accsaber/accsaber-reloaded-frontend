<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'

defineProps<{
  legend: string
  options: { value: string; disabled?: boolean; hint?: string }[]
  hideDisabled?: boolean
}>()

const picked = defineModel<string[]>({ required: true })
</script>

<template>
  <fieldset class="code-checks">
    <legend class="field-label">{{ legend }}</legend>
    <label
      v-for="option in options"
      :key="option.value"
      class="code-checks__option"
      :class="{ 'code-checks__option--off': option.disabled, 'code-checks__option--hidden': hideDisabled && option.disabled }"
    >
      <input v-model="picked" type="checkbox" :value="option.value" :disabled="option.disabled" />
      <code>{{ option.value }}</code>
      <HintTooltip v-if="option.hint" :text="option.hint" />
    </label>
  </fieldset>
</template>

<style scoped>
.code-checks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-xs) var(--space-md);
  margin: 0;
  padding: 0;
  border: none;
}

.code-checks legend {
  padding: 0 0 var(--space-xs);
}

.code-checks__option {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-height: 28px;
  font-size: var(--text-caption);
  color: var(--text-primary);
  cursor: pointer;
  transition:
    color var(--dur-enter) var(--ease-out),
    opacity var(--dur-enter) var(--ease-out),
    visibility var(--dur-enter);
}

.code-checks__option input {
  accent-color: var(--page-accent, var(--accent));
}

.code-checks__option code {
  font-family: var(--font-code);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code-checks__option--off {
  color: var(--text-tertiary);
  cursor: not-allowed;
}

.code-checks__option--hidden {
  opacity: 0;
  visibility: hidden;
}

@media (max-width: 560px) {
  .code-checks {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
