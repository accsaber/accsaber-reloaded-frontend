<script setup lang="ts">
import MapOfTheDayRow from '@/components/domain/MapOfTheDayRow.vue'
import MissionGroup from '@/components/domain/MissionGroup.vue'
import { useMapOfTheDay } from '@/composables/useMapOfTheDay'
import { formatDuration } from '@/utils/formatters'

defineProps<{ now: number }>()

const { today, loading } = useMapOfTheDay()
</script>

<template>
  <Transition name="collapse">
    <div v-if="loading || today" class="collapsible">
      <div class="motd-mission">
        <MissionGroup label="Map of the day"
          :note="today ? `ends in ${formatDuration(Date.parse(today.endsAt) - now)}` : undefined">
          <MapOfTheDayRow class="motd-mission__row" :entry="today" :loading="loading" compact />
        </MissionGroup>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.motd-mission {
  min-width: 0;
  padding-bottom: var(--space-sm);
}

.motd-mission__row {
  padding: var(--space-sm) var(--space-md);
}
</style>
