<script setup lang="ts">
import { clamp } from '@/utils/math'
import { computed, ref } from 'vue'
import type { Section } from './cuts'
import { AXIS_END, AXIS_WIDTH } from './timeline'

const props = defineProps<{
  view: Section
  playhead: number | null
}>()

const section = defineModel<Section | null>({ required: true })

const SHORTEST = 1
const KEY_STEP = 5
const KEY_LENGTH = 15

const root = ref<HTMLElement | null>(null)
let anchor: number | null = null

const range = computed(() => {
  const [start, end] = props.view
  if (!section.value) return null
  const [from, to] = section.value
  return from <= start && to >= end ? null : { '--from': (from - start) / (end - start), '--length': (to - from) / (end - start) }
})

const played = computed(() => {
  const [start, end] = props.view
  const { playhead } = props
  return playhead == null || playhead < start || playhead > end ? null : (playhead - start) / (end - start)
})

function timeAt(clientX: number): number {
  const { left, width } = root.value!.getBoundingClientRect()
  const [start, end] = props.view
  return start + clamp((clientX - left - AXIS_WIDTH) / (width - AXIS_WIDTH - AXIS_END), 0, 1) * (end - start)
}

function onDown(event: PointerEvent) {
  if (event.button !== 0) return
  anchor = timeAt(event.clientX)
}

function onMove(event: PointerEvent) {
  if (anchor == null) return
  const time = timeAt(event.clientX)
  if (Math.abs(time - anchor) < SHORTEST) return
  root.value!.setPointerCapture(event.pointerId)
  section.value = [Math.min(anchor, time), Math.max(anchor, time)]
}

function onUp(event: PointerEvent) {
  if (anchor != null && Math.abs(timeAt(event.clientX) - anchor) < SHORTEST) section.value = null
  anchor = null
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    section.value = null
    return
  }
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const [first, last] = props.view
  if (!section.value || !range.value) {
    section.value = [first, first + Math.min(KEY_LENGTH, (last - first) / 2)]
    return
  }
  const [from, to] = section.value
  const start = clamp(from + (event.key === 'ArrowRight' ? KEY_STEP : -KEY_STEP), first, last - (to - from))
  section.value = [start, start + to - from]
}
</script>

<template>
  <div ref="root" class="brush" :style="{ '--axis': `${AXIS_WIDTH}px`, '--end': `${AXIS_END}px` }" tabindex="0" role="group"
    aria-label="Section of the song" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="anchor = null"
    @keydown="onKey">
    <span v-if="range" class="brush__range" :style="range" />
    <slot />
    <span v-if="played != null" class="brush__playhead" :style="{ '--played': played }" />
  </div>
</template>

<style scoped>
.brush {
  --track: calc(100% - var(--axis) - var(--end));
  position: relative;
  border-radius: var(--radius-card);
  cursor: col-resize;
  touch-action: pan-y;
  user-select: none;
}

.brush:focus-visible {
  outline: 2px solid var(--accent);
}

.brush__range {
  position: absolute;
  inset-block: 0;
  left: calc(var(--axis) + var(--track) * var(--from));
  width: calc(var(--track) * var(--length));
  background: var(--bg-overlay);
}

.brush__playhead {
  position: absolute;
  inset-block: 0;
  left: var(--axis);
  width: var(--track);
  border-left: 2px solid var(--accent);
  pointer-events: none;
  translate: calc(100% * var(--played));
  transition: translate var(--dur-enter) linear;
}
</style>
