<script setup lang="ts">
import type { PlayNote } from '@/types/api/plays'
import { computed } from 'vue'
import { HAND_COLORS, isHit, lostPoints, type Section } from './cuts'
import { AXIS_END, AXIS_WIDTH } from './timeline'

const props = defineProps<{
  notes: PlayNote[]
  view: Section
}>()

const MIDDLE = 50
const LONGEST = 48
const SHORTEST = 3
const FULL_LOSS = 15

function tick(note: PlayNote): string {
  const length = isHit(note) ? SHORTEST + Math.min(lostPoints(note) / FULL_LOSS, 1) * (LONGEST - SHORTEST) : LONGEST
  return `M${note.time ?? 0} ${MIDDLE + (note.hand ? 1 : -1)}v${note.hand ? length : -length}`
}

const lanes = computed(() => [
  ...HAND_COLORS.map((color, hand) => ({ color, notes: props.notes.filter((note) => note.hand === hand && isHit(note)) })),
  { color: 'var(--text-primary)', notes: props.notes.filter((note) => !isHit(note)) },
].map(({ color, notes }) => ({ color, path: notes.map(tick).join('') })))
</script>

<template>
  <div class="lanes" :style="{ paddingRight: `${AXIS_END}px`, gridTemplateColumns: `${AXIS_WIDTH}px minmax(0, 1fr)` }">
    <span class="caption">Left</span>
    <span class="caption">Right</span>
    <svg class="lanes__notes" :viewBox="`${view[0]} 0 ${view[1] - view[0]} 100`" preserveAspectRatio="none" role="img"
      aria-label="Points lost on every note">
      <path v-for="lane in lanes" :key="lane.color" :d="lane.path" :stroke="lane.color" stroke-width="1.5"
        vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>

<style scoped>
.lanes {
  position: relative;
  display: grid;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  flex: none;
  height: 80px;
}

.lanes__notes {
  grid-area: 1 / 2 / span 2;
  width: 100%;
  height: 100%;
}
</style>
