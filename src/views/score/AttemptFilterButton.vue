<script setup lang="ts">
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import RangeSlider from '@/components/common/RangeSlider.vue'
import ToggleFilters, { type ToggleFilterGroup } from '@/components/domain/ToggleFilters.vue'
import type { PlayEndType } from '@/types/api/plays'
import { finishedAccuracy, type AccuracyRange, type Attempt, type AttemptFilters, type AttemptSort } from '@/utils/attempts'
import { computed } from 'vue'

const props = defineProps<{ attempts: Attempt[] }>()

const filters = defineModel<AttemptFilters>('filters', { required: true })
const range = defineModel<AccuracyRange | null>('range', { required: true })

const END_TOGGLES = [
  { key: 'completed', label: 'Completed', color: 'var(--attempt-completed)' },
  { key: 'restarted', label: 'Restarted', color: 'var(--attempt-restarted)' },
  { key: 'quit', label: 'Quit', color: 'var(--attempt-quit)' },
  { key: 'failed', label: 'Failed', color: 'var(--attempt-failed)' },
]

const SORT_TABS: { key: AttemptSort; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'best', label: 'Best' },
  { key: 'worst', label: 'Worst' },
]

const groups = computed<ToggleFilterGroup[]>(() => [
  { key: 'ends', label: 'Result', options: END_TOGGLES, selected: filters.value.ends },
])
const active = computed(() => filters.value.fullCombo || filters.value.sort !== 'newest' || !!range.value)

const bounds = computed<AccuracyRange | null>(() => {
  const values = props.attempts.flatMap((attempt) => finishedAccuracy(attempt) ?? [])
  if (!values.length) return null
  const low = Math.floor(Math.min(...values) * 100)
  const high = Math.ceil(Math.max(...values) * 100)
  return low < high ? [low, high] : null
})

function setRange([low, high]: AccuracyRange) {
  range.value = low === bounds.value![0] && high === bounds.value![1] ? null : [low, high]
}
</script>

<template>
  <ToggleFilters class="attempt-filters" :groups="groups" :active="active"
    @change="(_, ends) => { filters = { ...filters, ends: ends as PlayEndType[] } }">
    <BaseSwitch :model-value="filters.fullCombo" class="attempt-filters__switch" label="Full Combo Only"
      @update:model-value="filters = { ...filters, fullCombo: $event }" />
    <RangeSlider v-if="bounds" label="Accuracy %" :min="bounds[0]" :max="bounds[1]" :step="0.1"
      :model-value="range ?? bounds" @update:model-value="setRange" />
    <div>
      <h4 class="attempt-filters__label field-label">Sort By</h4>
      <BaseTabs variant="segmented" :columns="3" label="Sort by" :tabs="SORT_TABS" :model-value="filters.sort"
        @update:model-value="filters = { ...filters, sort: $event as AttemptSort }" />
    </div>
  </ToggleFilters>
</template>

<style scoped>
.attempt-filters {
  --filters-width: 230px;
}

.attempt-filters__switch {
  align-self: flex-start;
}

.attempt-filters__label {
  margin: 0 0 var(--space-sm);
}
</style>
