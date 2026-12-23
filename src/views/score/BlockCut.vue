<script setup lang="ts">
import { clamp } from '@/utils/math'
import { computed, useId } from 'vue'
import { DIRECTION_TURNS, DOT, HAND_COLORS, type AverageCut } from './cuts'

const props = defineProps<{
  hand: number
  direction?: number
  cut: AverageCut
}>()

const CENTER = 27
const PER_MM = 0.08
const FURTHEST = 20

const clipId = useId()

const drawing = computed(() => {
  const { offset, tilt } = props.cut
  if (offset == null) return null
  const x = CENTER - clamp(offset * PER_MM, -FURTHEST, FURTHEST)
  const lean = Math.tan((-(tilt ?? 0) * Math.PI) / 180) * CENTER
  const line = `M${x + lean} 0L${x - lean} ${CENTER * 2}`
  return { line, gap: `${line}H${CENTER}V0Z` }
})
</script>

<template>
  <svg class="block-cut" viewBox="0 0 54 54" aria-hidden="true">
    <g :transform="`rotate(${DIRECTION_TURNS[direction ?? DOT]} ${CENTER} ${CENTER})`">
      <clipPath :id="clipId"><rect x="7" y="7" width="40" height="40" rx="5" /></clipPath>
      <rect x="7" y="7" width="40" height="40" rx="5" :fill="HAND_COLORS[hand]" />
      <circle v-if="direction === DOT" class="block-cut__sign" :cx="CENTER" :cy="CENTER" r="5" />
      <path v-else-if="direction != null" class="block-cut__sign" d="M14 11H40L27 22Z" />
      <template v-if="drawing">
        <path class="block-cut__gap" :d="drawing.gap" :clip-path="`url(#${clipId})`" />
        <path class="block-cut__edge" :d="drawing.line" />
        <path class="block-cut__line" :d="drawing.line" />
      </template>
    </g>
  </svg>
</template>

<style scoped>
.block-cut__sign {
  fill: var(--text-primary);
}

.block-cut__gap {
  fill: var(--accent-overall);
}

.block-cut__edge {
  stroke: var(--bg-base);
  stroke-width: 3.5;
}

.block-cut__line {
  stroke: var(--text-primary);
  stroke-width: 2;
}
</style>
