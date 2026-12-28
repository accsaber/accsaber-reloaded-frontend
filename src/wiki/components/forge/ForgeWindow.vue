<script setup lang="ts">
import { computed } from 'vue'
import { clamp } from '@/utils/math'

const TICKS = 4

const props = defineProps<{
  min: number
  max: number
  windowMin: number
  windowMax: number
  axisLabel: string
  empty?: boolean
}>()

const span = computed(() => Math.max(0.0001, props.max - props.min))

function toPercent(value: number): number {
  return clamp(((value - props.min) / span.value) * 100, 0, 100)
}

const windowStart = computed(() => toPercent(Math.max(props.windowMin, props.min)))
const windowWidth = computed(() =>
  Math.max(0, toPercent(Math.min(props.windowMax, props.max)) - windowStart.value),
)

const ticks = computed(() =>
  Array.from({ length: TICKS + 1 }, (_, i) => {
    const value = props.min + (span.value * i) / TICKS
    return { value, percent: (i / TICKS) * 100 }
  }),
)
</script>

<template>
  <div class="window">
    <div class="window__track" :class="{ 'window__track--empty': empty }">
      <span
        v-if="!empty && windowWidth > 0"
        class="window__band"
        :style="{ left: `${windowStart}%`, width: `${windowWidth}%` }"
      />
      <span
        v-for="tick in ticks"
        :key="tick.value"
        class="window__tick"
        :style="{ left: `${tick.percent}%` }"
      />
    </div>
    <div class="window__scale">
      <span
        v-for="tick in ticks"
        :key="tick.value"
        class="window__scale-value"
        :style="{ left: `${tick.percent}%` }"
      >
        {{ tick.value.toFixed(1) }}
      </span>
    </div>
    <p class="caption window__axis">{{ axisLabel }}</p>
  </div>
</template>

<style scoped>
.window {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.window__track {
  position: relative;
  height: 46px;
  border-radius: var(--radius-btn);
  background: var(--bg-base);
}

.window__track--empty {
  outline: 1px solid var(--error);
  outline-offset: -1px;
}

.window__band {
  position: absolute;
  top: 0;
  bottom: 0;
  background: color-mix(in srgb, var(--accent) 18%, transparent);
  border-left: 1px solid var(--accent);
  border-right: 1px solid var(--accent);
}

.window__tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--bg-overlay);
}

.window__scale {
  position: relative;
  height: 16px;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-tertiary);
}

.window__scale-value {
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
}

.window__scale-value:first-child {
  transform: none;
}

.window__scale-value:last-child {
  transform: translateX(-100%);
}

.window__axis {
  margin: 0;
}
</style>
