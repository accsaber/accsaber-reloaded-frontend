<script setup lang="ts">
defineProps<{
  legend: string
  options: { value: string; disabled?: boolean; title?: string }[]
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
      :class="{ 'code-checks__option--off': option.disabled }"
      :title="option.title"
    >
      <input v-model="picked" type="checkbox" :value="option.value" :disabled="option.disabled" />
      <code>{{ option.value }}</code>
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

@media (max-width: 560px) {
  .code-checks {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
