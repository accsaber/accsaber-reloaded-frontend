<script setup lang="ts">
export interface BreakdownLine {
  label: string
  value: string
  detail?: string
  muted?: boolean
  total?: boolean
}

defineProps<{
  lines: BreakdownLine[]
}>()
</script>

<template>
  <dl class="breakdown">
    <div
      v-for="line in lines"
      :key="line.label"
      class="breakdown__line"
      :class="{ 'breakdown__line--muted': line.muted, 'breakdown__line--total': line.total }"
    >
      <dt>{{ line.label }}</dt>
      <dd class="breakdown__value">{{ line.value }}</dd>
      <dd v-if="line.detail" class="breakdown__detail">{{ line.detail }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.breakdown {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin: 0;
}

.breakdown__line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: var(--space-sm);
  color: var(--text-primary);
}

.breakdown__line--muted {
  color: var(--text-tertiary);
}

.breakdown__line--total {
  padding-top: var(--space-xs);
  border-top: 1px solid color-mix(in srgb, var(--text-tertiary) 40%, transparent);
  font-weight: 600;
}

.breakdown__value {
  margin: 0;
  font-family: var(--font-mono);
  text-align: right;
}

.breakdown__line--total .breakdown__value {
  color: var(--breakdown-total, inherit);
}

.breakdown__detail {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--text-tertiary);
}
</style>
