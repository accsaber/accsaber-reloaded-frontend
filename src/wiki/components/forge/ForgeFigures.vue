<script setup lang="ts">
import '@/wiki/components/demo.css'

defineProps<{
  items: { label: string; value: string; strong?: boolean }[]
}>()
</script>

<template>
  <div class="figures">
    <span
      v-for="item in items"
      :key="item.label"
      class="wiki-demo__field"
      :class="{ 'figures__item--strong': item.strong }"
    >
      <span class="field-label">{{ item.label }}</span>
      <span class="figures__value">{{ item.value }}</span>
    </span>
  </div>
</template>

<style scoped>
.figures {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-lg);
}

.figures__value {
  font-family: var(--font-mono);
  font-size: var(--text-card-title);
  color: var(--text-primary);
}

.figures__item--strong .figures__value {
  color: var(--accent);
  font-weight: 600;
}
</style>
