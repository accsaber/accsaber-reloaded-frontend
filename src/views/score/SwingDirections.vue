<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import type { PlayNote } from '@/types/api/plays'
import { formatCount, formatFixed } from '@/utils/formatters'
import { computed } from 'vue'
import BlockCut from './BlockCut.vue'
import { averageCut, averageOf, DOT, HAND_COLORS, HANDS, isAt, pointsText, ROWS, swingLines, type GridPosition } from './cuts'

const props = defineProps<{
  notes: PlayNote[]
  position: GridPosition
}>()

const LAYOUT = [4, 0, 5, 2, 8, 3, 6, 1, 7]

const here = computed(() => props.notes.filter((note) => isAt(note, props.position)))
const title = computed(() => {
  const { hand, x, y } = props.position
  return `${HANDS[hand].split(' ')[0]}, ${ROWS.find((row) => row.y === y)!.name} Row, Column ${x + 1}`
})

const swings = computed(() => LAYOUT.map((direction) => {
  const notes = here.value.filter((note) => note.direction === direction)
  return {
    direction,
    count: notes.length,
    points: averageOf(notes),
    cut: direction === DOT ? averageCut(notes, null) : averageCut(notes),
    lines: [pointsText(notes), ...swingLines(notes)],
  }
}))
</script>

<template>
  <section class="swings surface-card">
    <header class="swings__header">
      <h2 class="card-title" :style="{ color: HAND_COLORS[position.hand] }">{{ title }}</h2>
      <span class="swings__value">{{ formatFixed(averageOf(here), 2) }}</span>
    </header>
    <div class="swings__grid">
      <template v-for="swing in swings" :key="swing.direction">
        <HintTooltip v-if="swing.count" class="swings__cell swings__cell--played" variant="bare" align="center" :text="swing.lines.join(', ')">
          <template #trigger>
            <BlockCut class="swings__block" :hand="position.hand" :direction="swing.direction" :cut="swing.cut" />
            <span class="swings__value">{{ formatFixed(swing.points, 1) }}</span>
            <span class="caption">{{ formatCount(swing.count) }} {{ swing.count === 1 ? 'note' : 'notes' }}</span>
          </template>
          <span v-for="(line, i) in swing.lines" :key="i" class="swings__line">{{ line }}</span>
        </HintTooltip>
        <span v-else class="swings__cell" />
      </template>
    </div>
  </section>
</template>

<style scoped>
.swings {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.swings__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.swings__value {
  font-family: var(--font-mono);
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text-primary);
}

.swings__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-xs);
}

.swings__grid > .swings__cell {
  display: grid;
  align-content: center;
  justify-items: center;
  height: 104px;
  border-radius: var(--radius-btn);
  background: var(--bg-base);
}

.swings__grid > .swings__cell--played {
  transition: background-color var(--dur-fast) var(--ease-out);
}

.swings__grid > .swings__cell--played:is(:hover, :focus-visible) {
  background: var(--bg-elevated);
}

.swings__line {
  display: block;
}

.swings__block {
  width: 56px;
  height: 56px;
}
</style>
