<script setup lang="ts">
defineProps<{
  text: string
}>()
</script>

<template>
  <span class="time-left">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
    {{ text }}
  </span>
</template>

<style scoped>
.time-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
  font-family: var(--font-mono);
}
</style>
