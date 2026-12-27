<script setup lang="ts">
import MapOfTheDayRow from '@/components/domain/MapOfTheDayRow.vue'
import { useMapOfTheDay } from '@/composables/useMapOfTheDay'

const { today, loading } = useMapOfTheDay()
</script>

<template>
  <Transition name="collapse">
    <section v-if="loading || today" class="collapsible home-motd">
      <div class="surface-card home-motd__card">
        <h2 class="home-motd__title">Map of the day</h2>
        <MapOfTheDayRow class="home-motd__row" :entry="today" :loading="loading" />
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.home-motd__card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs) var(--space-md);
  min-width: 0;
  padding: var(--space-sm) var(--space-md);
}

.home-motd__title {
  font-size: var(--text-body);
  font-weight: 400;
  color: var(--text-secondary);
}

.home-motd__row {
  flex: 1 1 320px;
  min-width: 0;
}
</style>
