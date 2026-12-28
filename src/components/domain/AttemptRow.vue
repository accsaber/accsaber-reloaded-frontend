<script setup lang="ts">
import { attemptAccuracy, attemptLabel, attemptToken, type Attempt } from '@/utils/attempts'
import { formatAccuracy, formatFullDateTime } from '@/utils/formatters'

defineProps<{
  attempt: Attempt
  selected: boolean
}>()
</script>

<template>
  <button type="button" class="attempt-row" :aria-pressed="selected">
    <slot />
    <span class="attempt-row__text">
      <span class="attempt-row__label" :style="{ color: `var(${attemptToken(attempt)})` }">{{ attemptLabel(attempt) }}</span>
      <span class="caption">{{ formatFullDateTime(attempt.date) }}</span>
    </span>
    <span class="attempt-row__accuracy">{{ formatAccuracy(attemptAccuracy(attempt)) }}</span>
  </button>
</template>

<style scoped>
.attempt-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  height: 48px;
  padding: 0 var(--space-sm);
  border: 0;
  border-radius: var(--radius-btn);
  background: none;
  font: inherit;
  font-size: var(--text-body);
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.attempt-row:hover {
  background: var(--bg-elevated);
}

.attempt-row[aria-pressed='true'],
.attempt-row:active {
  background: var(--bg-overlay);
}

.attempt-row:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.attempt-row__text {
  display: grid;
  flex: var(--attempt-text, 1);
  min-width: 0;
}

.attempt-row__label,
.attempt-row__text .caption {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attempt-row__accuracy {
  min-width: 52px;
  text-align: right;
  font-family: var(--font-mono);
  font-weight: 500;
}
</style>
