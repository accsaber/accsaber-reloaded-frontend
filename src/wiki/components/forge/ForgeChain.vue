<script setup lang="ts">
import { computed } from 'vue'
import { formatAccuracy } from '@/utils/formatters'
import { clamp } from '@/utils/math'

export interface ChainStep {
  label: string
  detail: string
  value: number
}

const props = defineProps<{
  steps: ChainStep[]
  accuracy: number | null
}>()

const final = computed(() => props.steps[props.steps.length - 1].value)

const bounds = computed(() => {
  const values = props.steps.map((s) => s.value)
  const min = Math.min(...values) * 0.94
  const max = Math.max(...values) * 1.02
  return { min, span: Math.max(1, max - min) }
})

function barPercent(value: number): number {
  return clamp(((value - bounds.value.min) / bounds.value.span) * 100, 4, 100)
}

function delta(index: number): number | null {
  if (index === 0) return null
  return props.steps[index].value - props.steps[index - 1].value
}
</script>

<template>
  <div class="chain">
    <ol class="chain__list">
      <li
        v-for="(step, index) in steps"
        :key="step.label"
        class="chain__step"
      >
        <div class="chain__head">
          <span class="chain__label">{{ step.label }}</span>
          <span class="chain__value">
            {{ Math.round(step.value).toLocaleString() }}
            <span
              v-if="delta(index) !== null && Math.abs(delta(index) as number) >= 1"
              class="chain__delta"
              :class="(delta(index) as number) > 0 ? 'chain__delta--up' : 'chain__delta--down'"
            >
              {{ (delta(index) as number) > 0 ? '+' : '' }}{{ Math.round(delta(index) as number).toLocaleString() }}
            </span>
          </span>
        </div>
        <div class="chain__track">
          <span class="chain__fill" :style="{ width: `${barPercent(step.value)}%` }" />
        </div>
        <p class="caption chain__detail">{{ step.detail }}</p>
      </li>
    </ol>

    <p class="chain__final">
      <span class="field-label">Final Target</span>
      <span class="chain__final-value">
        <template v-if="accuracy !== null">{{ formatAccuracy(accuracy) }}</template>
        <template v-else>{{ Math.round(final).toLocaleString() }} AP</template>
      </span>
    </p>
  </div>
</template>

<style scoped>
.chain {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.chain__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.chain__step {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.chain__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.chain__label {
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-secondary);
}

.chain__step + .chain__step .chain__label {
  color: var(--text-primary);
}

.chain__value {
  font-family: var(--font-mono);
  font-size: var(--text-body);
  color: var(--text-primary);
  white-space: nowrap;
}

.chain__delta {
  margin-left: var(--space-xs);
  font-size: var(--text-caption);
}

.chain__delta--up {
  color: var(--success);
}

.chain__delta--down {
  color: var(--warning);
}

.chain__track {
  height: 3px;
  background: var(--bg-overlay);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.chain__fill {
  display: block;
  height: 100%;
  background: var(--text-tertiary);
  transition: width var(--dur-enter) var(--ease-out);
}

.chain__step + .chain__step .chain__fill {
  background: var(--accent);
}

.chain__detail {
  margin: 0;
}

.chain__final {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
  margin: 0;
}

.chain__final-value {
  font-family: var(--font-mono);
  font-size: var(--text-stat-lg);
  font-weight: 600;
  color: var(--accent);
}
</style>
