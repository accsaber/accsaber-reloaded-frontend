<script setup lang="ts">
import RankChange from '@/components/common/RankChange.vue'
import { computed } from 'vue'

const props = defineProps<{
  label: string
  value: number | string
  trend?: number
  decimals?: number
}>()

const text = computed(() =>
  typeof props.value === 'number' ? props.value.toFixed(props.decimals ?? 2) : props.value,
)
</script>

<template>
  <div class="stat-block">
    <div class="stat-block__header">
      <span class="stat-block__label">{{ label }}</span>
      <slot name="label-suffix" />
    </div>
    <div :key="text" class="stat-block__value">{{ text }}</div>
    <RankChange v-if="trend" :value="trend" />
    <slot />
  </div>
</template>

<style scoped>
.stat-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
}

.stat-block__header {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.stat-block__label {
  font-size: var(--text-caption);
  color: var(--text-secondary);
}

.stat-block__value {
  min-height: 1lh;
  font-family: var(--font-mono);
  font-size: var(--text-section-heading);
  font-weight: 500;
  color: var(--text-primary);
  animation: placeholder-in var(--dur-enter) var(--ease-out);
}
</style>
