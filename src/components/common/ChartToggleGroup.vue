<script setup lang="ts">
import type { ChartToggle } from '@/types/display'

defineProps<{
  toggles: ChartToggle[]
  active: string[]
  label: string
  fill?: boolean
}>()

defineEmits<{ select: [key: string] }>()
</script>

<template>
  <div class="chart-toggles" :class="{ 'chart-toggles--fill': fill }" role="group" :aria-label="label">
    <button v-for="toggle in toggles" :key="toggle.key" type="button" class="chart-toggles__btn pressable"
      :class="{ 'chart-toggles__btn--active': active.includes(toggle.key) }"
      :aria-pressed="active.includes(toggle.key)"
      :style="toggle.color ? { '--toggle-color': toggle.color } : undefined" @click="$emit('select', toggle.key)">
      {{ toggle.label }}
    </button>
  </div>
</template>

<style scoped>
.chart-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  padding: 2px;
  background: var(--bg-surface);
  border-radius: var(--radius-btn);
}

.chart-toggles--fill {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
}

.chart-toggles--fill .chart-toggles__btn {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chart-toggles--fill .chart-toggles__btn:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.chart-toggles__btn {
  height: calc(var(--control-h) - 4px);
  padding: 0 var(--space-sm);
  border: none;
  border-radius: calc(var(--radius-btn) - 2px);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.5;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.chart-toggles__btn:hover {
  color: var(--text-primary);
}

.chart-toggles__btn--active {
  background: var(--bg-overlay);
  color: var(--toggle-color, var(--text-primary));
}
</style>
