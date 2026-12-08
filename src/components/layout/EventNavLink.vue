<script setup lang="ts">
import type { EventResponse } from '@/types/api/events'

defineProps<{
  event: EventResponse
  verb: string
  countdown: string
  variant: 'bar' | 'drawer'
}>()

const emit = defineEmits<{
  navigate: []
}>()
</script>

<template>
  <router-link
    class="event-link"
    :class="`event-link--${variant}`"
    :to="{ path: '/news', query: { event: event.slug } }"
    :aria-label="`${event.title} event ${verb} in ${countdown}`"
    @click="emit('navigate')"
  >
    <span class="event-link__title">{{ event.title }}</span>
    <span class="event-link__time">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      {{ countdown }}
    </span>
  </router-link>
</template>

<style scoped>
.event-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  height: var(--control-h);
  max-width: 340px;
  padding: 0 var(--space-sm);
  border-radius: var(--radius-btn);
  text-decoration: none;
  font-size: var(--text-body);
  white-space: nowrap;
  transition: background var(--dur-fast) var(--ease-out);
}

.event-link:hover {
  background: color-mix(in srgb, var(--navbar-text-strong) 10%, transparent);
}

.event-link__title {
  font-weight: 600;
  color: var(--navbar-text-strong);
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.event-link__time {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--navbar-text);
  font-family: var(--font-mono);
  flex-shrink: 0;
}

.event-link--drawer {
  display: flex;
  justify-content: space-between;
  height: 44px;
  max-width: none;
  padding: 0 var(--space-md);
}

.event-link--drawer:hover {
  background: var(--bg-surface);
}

.event-link--drawer .event-link__title {
  color: var(--text-primary);
}

.event-link--drawer .event-link__time {
  color: var(--text-secondary);
}

@media (max-width: 767px) {
  .event-link--bar {
    display: none;
  }
}
</style>
