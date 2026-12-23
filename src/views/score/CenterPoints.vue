<script setup lang="ts">
import BaseTabs from '@/components/common/BaseTabs.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import type { PlayNote } from '@/types/api/plays'
import { formatCount } from '@/utils/formatters'
import { computed, ref } from 'vue'
import { HAND_COLORS, isHit, MOST_CENTER, rightwardOffset, SWING_MISSING, swingMissing } from './cuts'

const props = defineProps<{
  notes: PlayNote[]
}>()

const VIEWS = [{ key: 'points', label: 'Total' }, { key: 'sides', label: 'Left And Right' }]
const LABEL_STEP = 5

const view = ref('points')
const split = computed(() => view.value === 'sides')
const hits = computed(() => props.notes.filter(isHit))
const missing = computed(() => swingMissing(hits.value))
const sideless = computed(() => hits.value.filter((note) => note.center !== MOST_CENTER && !rightwardOffset(note)).length)

function columnOf(note: PlayNote): number | null {
  const points = note.center ?? 0
  if (!split.value || points === MOST_CENTER) return points
  const offset = rightwardOffset(note)
  if (!offset) return null
  return offset < 0 ? points : 2 * MOST_CENTER - points
}

const columns = computed(() => {
  const counts = Array.from({ length: (split.value ? 2 : 1) * MOST_CENTER + 1 }, () => [0, 0])
  for (const note of hits.value) {
    const column = columnOf(note)
    if (column != null) counts[column][note.hand]++
  }
  const highest = Math.max(1, ...counts.flat())
  return counts.map(([left, right], index) => {
    const points = MOST_CENTER - Math.abs(MOST_CENTER - index)
    const side = split.value && points < MOST_CENTER ? (index < MOST_CENTER ? 'left' : 'right') : ''
    return {
      index,
      label: !split.value || points % LABEL_STEP === 0 ? `${points}${side.charAt(0).toUpperCase()}` : '',
      text: `${points}s${side && ` ${side} of center`}: ${formatCount(left)}L, ${formatCount(right)}R`,
      heights: [left / highest, right / highest],
    }
  })
})
</script>

<template>
  <section class="centers surface-card">
    <header class="centers__header">
      <h2 class="card-title">Center Points</h2>
      <BaseTabs v-model="view" :tabs="VIEWS" variant="segmented" label="Center points" />
    </header>
    <p v-if="split && missing" class="centers__missing caption">{{ SWING_MISSING }}</p>
    <div v-else class="centers__columns">
      <HintTooltip v-for="column in columns" :key="`${view}${column.index}`" class="centers__column" variant="bare" align="center"
        :text="column.text">
        <template #trigger>
          <span class="centers__bars">
            <span v-for="(height, hand) in column.heights" :key="hand" class="centers__bar"
              :style="{ '--height': height, background: HAND_COLORS[hand] }" />
          </span>
          <span class="centers__label caption">{{ column.label }}</span>
        </template>
      </HintTooltip>
    </div>
    <p class="caption" :class="{ 'centers__sideless--hidden': !split || !sideless || missing }">
      {{ formatCount(sideless) }} sideways and dot cuts left out
    </p>
  </section>
</template>

<style scoped>
.centers {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.centers__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.centers__missing {
  flex: 1;
  align-content: center;
  min-height: 200px;
  text-align: center;
}

.centers__sideless--hidden {
  visibility: hidden;
}

.centers__columns {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  flex: 1;
}

.centers__column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  min-height: 200px;
  border-radius: var(--radius-btn);
}

.centers__column:hover {
  background: var(--bg-elevated);
}

.centers__bars {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  width: 100%;
  padding: var(--space-xs) 15% 0;
}

.centers__label {
  height: 1lh;
  white-space: nowrap;
}

.centers__bar {
  flex: 1;
  height: 100%;
  transform: scaleY(var(--height));
  transform-origin: bottom;
  transition: transform var(--dur-enter) var(--ease-out);
}
</style>
