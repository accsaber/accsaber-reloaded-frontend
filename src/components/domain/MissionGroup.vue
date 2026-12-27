<script setup lang="ts">
defineProps<{
  label: string
  note?: string
}>()
</script>

<template>
  <section class="mission-group">
    <header class="mission-group__head">
      <span class="mission-group__label">{{ label }}</span>
      <span v-if="note" class="caption">{{ note }}</span>
    </header>
    <slot />
  </section>
</template>

<style scoped>
.mission-group {
  display: flex;
  flex-direction: column;
}

.mission-group + .mission-group {
  margin-top: var(--space-sm);
}

.mission-group__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md) var(--space-xs);
}

.mission-group__label {
  font-weight: 600;
  color: var(--text-secondary);
}
</style>
