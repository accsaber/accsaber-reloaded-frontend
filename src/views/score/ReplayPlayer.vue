<script setup lang="ts">
import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { BL_REPLAYER_ORIGIN, replayFrom, type ResolvedReplay } from '@/utils/replay'
import { onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'

export interface ReplayStart {
  time: number
}

const props = defineProps<{
  replay: ResolvedReplay
  start: ReplayStart
}>()

const emit = defineEmits<{
  progress: [time: number | null]
}>()

const root = ref<HTMLElement | null>(null)
const frame = ref<HTMLIFrameElement | null>(null)
const opened = shallowRef(props.start)
const loads = ref(0)
let ready = false

function show() {
  root.value?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
}

function seek() {
  frame.value?.contentWindow?.postMessage(
    { type: 'replayx:transport', version: 1, transport: { time: props.start.time, playing: true } },
    BL_REPLAYER_ORIGIN,
  )
}

function onMessage(event: MessageEvent) {
  if (event.origin !== BL_REPLAYER_ORIGIN || event.source !== frame.value?.contentWindow) return
  const { type, ready: playing, time } = event.data ?? {}
  if (type === 'replayx:state' && playing) emit('progress', time)
  if (type === 'replayx:ready') {
    ready = true
    if (props.start !== opened.value) seek()
  }
}

watch(() => props.start, (start) => {
  show()
  if (props.replay.provider === 'beatleader_replayer') {
    if (ready) seek()
    return
  }
  opened.value = start
  loads.value++
})

onMounted(() => {
  emit('progress', null)
  window.addEventListener('message', onMessage)
})
onUnmounted(() => window.removeEventListener('message', onMessage))

defineExpose({ show })
</script>

<template>
  <div ref="root" class="replay">
    <iframe ref="frame" :key="loads" :src="replayFrom(replay, opened.time)" title="Replay" allow="autoplay; fullscreen"
      allowfullscreen />
  </div>
</template>

<style scoped>
.replay {
  scroll-margin-block: calc(var(--navbar-height) + var(--space-md)) var(--space-md);
}

.replay iframe {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: none;
  border-radius: var(--radius-card);
  background: var(--bg-surface);
}
</style>
