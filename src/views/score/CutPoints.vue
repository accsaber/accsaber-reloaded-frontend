<script setup lang="ts">
import BaseTabs from '@/components/common/BaseTabs.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import type { PlayCutCount, PlayNote } from '@/types/api/plays'
import { BEST_CUT, cutPoints } from '@/utils/cuts'
import { formatCount } from '@/utils/formatters'
import { computed, ref } from 'vue'
import { HAND_COLORS, SWING_MISSING, swingMissing } from './cuts'

const props = defineProps<{
  notes: PlayNote[]
  counts?: PlayCutCount[]
}>()

const VIEWS = [{ key: 'points', label: 'Total' }, { key: 'sides', label: 'Left And Right' }]
const LABEL_STEP = 5
const LOWEST_CUT = 100
const BEST_COLUMN = BEST_CUT - LOWEST_CUT

const view = ref('points')
const split = computed(() => view.value === 'sides')
const missing = computed(() => swingMissing(props.notes))

function columnOf(note: PlayNote): number {
  const column = cutPoints(note) - LOWEST_CUT
  return split.value && note.swing && note.swing.offset < 0 ? 2 * BEST_COLUMN - column : column
}

const columns = computed(() => {
  const counts = Array.from({ length: (split.value ? 2 : 1) * BEST_COLUMN + 1 }, () => [0, 0])
  for (const note of props.notes) {
    if (cutPoints(note) >= LOWEST_CUT) counts[columnOf(note)][note.hand]++
  }
  const highest = Math.max(1, ...counts.flat())
  return counts.map(([left, right], index) => {
    const points = BEST_CUT - Math.abs(BEST_COLUMN - index)
    const side = split.value && points < BEST_CUT ? (index < BEST_COLUMN ? 'left' : 'right') : ''
    const streak = !split.value && props.counts?.find((cut) => cut.points === points)?.streak
    const major = points % LABEL_STEP === 0
    return {
      index,
      major,
      label: !split.value || major ? `${points}${side.charAt(0).toUpperCase()}` : '',
      text: `${points}s${side && ` ${side} of center`}: ${formatCount(left)}L, ${formatCount(right)}R${streak ? `, ${formatCount(streak)} in a row` : ''}`,
      heights: [left / highest, right / highest],
    }
  })
})
</script>

<template>
  <section class="cut-points surface-card">
    <header class="cut-points__header">
      <h2 class="card-title">Cut Points</h2>
      <BaseTabs v-model="view" :tabs="VIEWS" variant="segmented" label="Cut points" />
    </header>
    <p v-if="split && missing" class="cut-points__missing caption">{{ SWING_MISSING }}</p>
    <div v-else class="cut-points__columns">
      <HintTooltip v-for="column in columns" :key="`${view}${column.index}`" class="cut-points__column" variant="bare" align="center"
        :text="column.text">
        <template #trigger>
          <span class="cut-points__bars">
            <span v-for="(height, hand) in column.heights" :key="hand" class="cut-points__bar"
              :style="{ '--height': height, background: HAND_COLORS[hand] }" />
          </span>
          <span class="cut-points__label caption" :class="{ 'cut-points__label--minor': !column.major }">{{ column.label }}</span>
        </template>
      </HintTooltip>
    </div>
  </section>
</template>

<style scoped>
.cut-points {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
  container-type: inline-size;
}

.cut-points__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.cut-points__missing {
  flex: 1;
  align-content: center;
  min-height: 200px;
  text-align: center;
}

.cut-points__columns {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  flex: 1;
}

.cut-points__column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  min-height: 200px;
  border-radius: var(--radius-btn);
}

.cut-points__column:hover {
  background: var(--bg-elevated);
}

.cut-points__bars {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  width: 100%;
  padding: var(--space-xs) 15% 0;
}

.cut-points__label {
  align-self: center;
  height: 1lh;
  white-space: nowrap;
}

@container (max-width: 400px) {
  .cut-points__label--minor {
    visibility: hidden;
  }
}

.cut-points__bar {
  flex: 1;
  height: 100%;
  transform: scaleY(var(--height));
  transform-origin: bottom;
  transition: transform var(--dur-enter) var(--ease-out);
}
</style>
