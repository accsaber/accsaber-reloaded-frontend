<script setup lang="ts">
import TimeLeft from '@/components/common/TimeLeft.vue'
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
    <TimeLeft class="event-link__time" :text="countdown" />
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
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  text-decoration: none;
  font-size: var(--text-body);
  white-space: nowrap;
  transition: background var(--dur-fast) var(--ease-out);
}

.event-link:hover {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}

.event-link__title {
  font-weight: 600;
  color: var(--navbar-text-strong);
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.event-link__time {
  color: var(--navbar-text);
}

.event-link--drawer {
  display: flex;
  justify-content: space-between;
  height: 44px;
  max-width: none;
  padding: 0 var(--space-md);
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
