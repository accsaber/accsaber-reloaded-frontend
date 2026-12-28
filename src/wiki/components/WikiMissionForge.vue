<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import IconButton from '@/components/common/IconButton.vue'
import UserPicker from '@/components/domain/UserPicker.vue'
import MissionCard from '@/components/domain/MissionCard.vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useSmoothHeight } from '@/composables/useSmoothHeight'
import ForgeBars from '@/wiki/components/forge/ForgeBars.vue'
import ForgeBoard from '@/wiki/components/forge/ForgeBoard.vue'
import ForgeChain from '@/wiki/components/forge/ForgeChain.vue'
import ForgeFigures from '@/wiki/components/forge/ForgeFigures.vue'
import ForgeMapPool from '@/wiki/components/forge/ForgeMapPool.vue'
import ForgeRoll from '@/wiki/components/forge/ForgeRoll.vue'
import ForgeWindow from '@/wiki/components/forge/ForgeWindow.vue'
import { buildMission } from '@/wiki/forge/buildMission'
import { createSources } from '@/wiki/forge/sources'
import { FAILURES, type ForgeFailure, type ForgeProfile, type ForgeStage, type ForgeVisualKind } from '@/wiki/forge/stages'
import { slotTemplates, TEMPLATES, type MissionTemplate } from '@/wiki/forge/templates'
import { weightedPick } from '@/wiki/missionSim'
import { computed, onUnmounted, ref, shallowRef, watch, type Component } from 'vue'

const props = defineProps<{
  profile: ForgeProfile | null
  target: string | null
  targetNotice?: string | null
}>()

const emit = defineEmits<{
  'update:target': [value: string | null]
  pick: [user: { userId: string; userName: string } | null]
}>()

const AUTO_MS = 7000

const VISUALS: Record<ForgeVisualKind, Component> = {
  bars: ForgeBars,
  board: ForgeBoard,
  chain: ForgeChain,
  figures: ForgeFigures,
  maps: ForgeMapPool,
  mission: MissionCard,
  roll: ForgeRoll,
  window: ForgeWindow,
}

const GHOST_STATIONS = ['Mission', 'Category', 'Band', 'Starting point', 'Range', 'Map', 'Target', 'Reward', 'Result']
const GHOST_BARS = [62, 40, 78, 55, 34, 70, 48, 88, 44, 58]

const SELECT_OPTIONS = [
  { value: 'random', label: 'Surprise me', description: 'a random daily' },
  ...TEMPLATES.map(({ code, name, hint, slot }) => ({
    value: code,
    label: name,
    description: `${slot === 'weekly' ? 'weekly' : 'daily'}, ${hint}`,
  })),
]

const CHOSEN_ATTEMPTS = 3
const RANDOM_ATTEMPTS = 6

const SAME_EVERY_TIME = new Set<ForgeFailure>(['no-plays', 'few-plays', 'no-clan', 'no-map-of-the-day'])

const choice = ref('random')
const index = ref(0)
const readoutBody = ref<HTMLElement | null>(null)
const readoutContent = ref<HTMLElement | null>(null)

useSmoothHeight(readoutBody, readoutContent)

const furthest = ref(0)
const playing = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)
const stages = shallowRef<ForgeStage[]>([])
const failures = ref<ForgeFailure[]>([])

const sources = createSources()

const reduceMotion = useReducedMotion()

let timer: number | null = null
let latestForge = 0

function clearTimer() {
  if (timer !== null) {
    window.clearTimeout(timer)
    timer = null
  }
}

function scheduleNext() {
  clearTimer()
  if (!playing.value) return
  if (index.value >= stages.value.length - 1) {
    playing.value = false
    return
  }
  timer = window.setTimeout(() => {
    goTo(index.value + 1, true)
    scheduleNext()
  }, AUTO_MS)
}

function goTo(next: number, keepPlaying = false) {
  if (!keepPlaying) {
    playing.value = false
    clearTimer()
  }
  index.value = Math.max(0, Math.min(stages.value.length - 1, next))
  if (index.value > furthest.value) furthest.value = index.value
}

function chosenTemplate(): MissionTemplate {
  const picked = TEMPLATES.find((template) => template.code === choice.value)
  return picked ?? weightedPick(slotTemplates(Math.random() < 0.5 ? 'first' : 'second'))
}

async function buildUntilItWorks(profile: ForgeProfile) {
  const chosen = choice.value !== 'random'
  const attempts = chosen ? CHOSEN_ATTEMPTS : RANDOM_ATTEMPTS
  const failed: ForgeFailure[] = []
  for (;;) {
    const built = await buildMission(profile, chosenTemplate(), sources)
    if (!built.failure) return { stages: built.stages, failed }
    failed.push(built.failure)
    if (failed.length === attempts || (chosen && SAME_EVERY_TIME.has(built.failure))) return { stages: built.stages, failed }
  }
}

function reset() {
  latestForge++
  clearTimer()
  playing.value = false
  loading.value = false
  error.value = null
}

onUnmounted(reset)

function show(built: ForgeStage[], failed: ForgeFailure[]) {
  stages.value = built
  failures.value = failed
  index.value = 0
  furthest.value = 0
}

async function forge() {
  if (!props.profile) return
  reset()
  const request = latestForge
  loading.value = true
  try {
    const built = await buildUntilItWorks(props.profile)
    if (request !== latestForge) return
    show(built.stages, built.failed)
    if (gaveUp.value) return
    if (reduceMotion.value) {
      furthest.value = built.stages.length - 1
      return
    }
    playing.value = true
    scheduleNext()
  } catch {
    if (request !== latestForge) return
    show([], [])
    error.value = "Couldn't reach the leaderboards to build this one. Try again in a moment."
  } finally {
    if (request === latestForge) loading.value = false
  }
}

function togglePlay() {
  playing.value = !playing.value
  if (playing.value) scheduleNext()
  else clearTimer()
}

watch(choice, () => {
  if (loading.value || stages.value.length) void forge()
})

watch(() => props.profile?.userId, () => {
  reset()
  show([], [])
})

const gaveUp = computed(() => failures.value.length > 0 && stages.value[stages.value.length - 1]?.visual.kind !== 'mission')
const triedReasons = computed(() => [...new Set(failures.value)].map((reason) => FAILURES[reason]).join('; '))
const stage = computed(() => stages.value[index.value] ?? null)
const atStart = computed(() => index.value === 0)
const atEnd = computed(() => index.value >= stages.value.length - 1)

const targetPlaceholder = computed(() => {
  if (!props.profile) return 'Loading...'
  return props.profile.real ? 'your profile' : props.profile.name
})

const stations = computed(() =>
  stages.value.map((s, i) => ({
    key: `${s.label}-${i}`,
    label: s.label,
    index: i,
    done: i < index.value,
    current: i === index.value,
    reached: i <= furthest.value,
  })),
)
</script>

<template>
  <section class="forge" aria-label="Mission builder">
    <header class="forge__head">
      <BaseButton
        class="forge__cta"
        variant="primary"
        :disabled="loading || !profile"
        @click="forge"
      >
        {{ loading ? 'Forging' : stages.length ? 'Forge Another' : 'Forge a Mission' }}
      </BaseButton>
      <BaseSelect v-model="choice" :options="SELECT_OPTIONS" placeholder="Mission" searchable />
      <span class="caption">against</span>
      <UserPicker
        class="forge__picker"
        :model-value="target"
        :placeholder="targetPlaceholder"
        @update:model-value="emit('update:target', $event)"
        @select="emit('pick', $event)"
      />
    </header>

    <p v-if="targetNotice" class="caption">{{ targetNotice }}</p>
    <p v-if="!profile" class="caption">Loading a profile to build against.</p>
    <p v-else-if="error" class="caption forge__notice--bad">{{ error }}</p>

    <button
      v-if="profile && !stages.length"
      type="button"
      class="poster"
      :disabled="loading"
      aria-label="Forge a mission"
      @click="forge"
    >
      <span class="poster__ghost" aria-hidden="true">
        <span class="chainrail">
          <span v-for="label in GHOST_STATIONS" :key="label" class="chainrail__station">
            <span class="chainrail__bar" />
            <span class="chainrail__label">{{ label }}</span>
          </span>
        </span>
        <span class="poster__readout">
          <span class="poster__line poster__line--title" />
          <span class="poster__bars">
            <span
              v-for="(height, i) in GHOST_BARS"
              :key="i"
              class="poster__bar"
              :style="{ height: `${height}%` }"
            />
          </span>
          <span class="poster__line" style="width: 88%" />
          <span class="poster__line" style="width: 72%" />
          <span class="poster__line" style="width: 55%" />
        </span>
      </span>
      <span class="poster__play" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      </span>
      <span class="poster__hint" aria-hidden="true">
        {{ loading ? 'Forging' : 'Forge a Mission' }}
      </span>
    </button>

    <template v-if="stages.length">
      <nav class="chainrail" aria-label="Build stages">
        <button
          v-for="station in stations"
          :key="station.key"
          type="button"
          class="chainrail__station"
          :class="{
            'chainrail__station--done': station.done,
            'chainrail__station--current': station.current,
            'chainrail__station--ahead': !station.reached,
          }"
          :aria-current="station.current ? 'step' : undefined"
          @click="goTo(station.index)"
        >
          <span class="chainrail__bar" />
          <span class="chainrail__label">{{ station.label }}</span>
        </button>
      </nav>

      <div v-if="stage" class="readout">
        <div ref="readoutBody" class="readout__body">
          <div ref="readoutContent" class="readout__content">
            <h4 class="card-title">{{ stage.title }}</h4>

            <div class="readout__visual">
              <component :is="VISUALS[stage.visual.kind]" v-bind="stage.visual.props" />
            </div>

            <p class="readout__note">{{ stage.note }}</p>
          </div>
        </div>

        <div class="controls">
          <span
            v-if="playing && !atEnd"
            :key="index"
            class="controls__tick"
            :style="{ animationDuration: `${AUTO_MS}ms` }"
          />
          <div class="controls__row">
            <IconButton icon="back" label="Previous stage" :disabled="atStart" @click="goTo(index - 1)" />
            <IconButton :label="playing ? 'Pause' : 'Play'" :disabled="atEnd" @click="togglePlay">
              <svg v-if="playing" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
              <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="7 4 20 12 7 20" />
              </svg>
            </IconButton>
            <IconButton label="Next stage" :disabled="atEnd" @click="goTo(index + 1)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </IconButton>
            <span class="controls__count">{{ index + 1 }} / {{ stages.length }}</span>
          </div>
        </div>
      </div>

      <p v-if="gaveUp" class="caption forge__notice--bad">
        We couldn't make this one{{ failures.length > 1 ? ` in ${failures.length} tries` : '' }}: {{ triedReasons }}. In the game you'd just get a different mission.
      </p>
      <p v-else-if="failures.length" class="caption">
        It took {{ failures.length + 1 }} tries: {{ triedReasons }}.
      </p>
    </template>

    <p class="caption">
      Everything here is live and uses the same maths as the game. These won't be your actual
      missions though, you get a different one every time.
    </p>
  </section>
</template>

<style scoped>
.forge {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  margin: 0 0 var(--space-lg);
}

.forge__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.forge__head :deep(.forge__cta) {
  min-width: 150px;
  justify-content: center;
}

.forge__head :deep(.base-select__trigger) {
  min-width: 240px;
}

.forge__head :deep(.forge__picker) {
  flex: 1;
  min-width: 150px;
}

.forge__notice--bad {
  color: var(--error);
}

.chainrail {
  display: flex;
  gap: var(--space-xs);
}

.chainrail__station {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm) 0;
  border: none;
  background: none;
  font: inherit;
  font-size: var(--text-caption);
  line-height: 1.3;
  text-align: left;
  color: var(--text-tertiary);
  transition: color var(--dur-fast) var(--ease-out);
}

button.chainrail__station {
  cursor: pointer;
}

.chainrail__bar {
  height: 4px;
  border-radius: var(--radius-xs);
  background: var(--bg-overlay);
  transition: background-color var(--dur-fast) var(--ease-out);
}

.chainrail__station--done {
  color: var(--text-secondary);
}

.chainrail__station--current {
  color: var(--text-primary);
  font-weight: 600;
}

.chainrail__station--done .chainrail__bar,
.chainrail__station--current .chainrail__bar {
  background: var(--accent);
}

button.chainrail__station:hover {
  color: var(--text-primary);
}

.chainrail__station:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-btn);
}

.readout {
  display: flex;
  flex-direction: column;
  min-height: 340px;
}

.readout__body {
  flex: 1 1 auto;
}

.readout__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding-bottom: var(--space-sm);
}

.readout__note {
  margin: 0;
  max-width: 50ch;
  font-size: var(--text-body);
  line-height: 1.65;
  color: var(--text-secondary);
}

.controls {
  position: sticky;
  bottom: var(--space-md);
  z-index: 1;
  align-self: flex-end;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-xs);
}

.controls__tick {
  height: 1px;
  background: var(--accent);
  transform-origin: left center;
  animation: controls-tick linear forwards;
}

@keyframes controls-tick {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.controls__row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs);
  border-radius: var(--radius-btn);
  background: var(--bg-elevated);
}

.controls__count {
  padding: 0 var(--space-sm);
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .controls__tick {
    animation: none;
    transform: scaleX(1);
  }
}

@media (max-width: 640px) {
  .readout {
    min-height: 360px;
  }

  .chainrail__label {
    display: none;
  }

  .forge__head :deep(.forge__cta),
  .forge__head :deep(.forge__picker) {
    flex: 1 1 100%;
  }

  .forge__head :deep(.base-select) {
    flex: 1;
    min-width: 0;
  }

  .forge__head :deep(.base-select__trigger) {
    min-width: 0;
    width: 100%;
  }

}

.poster {
  position: relative;
  display: block;
  width: 100%;
  min-height: 396px;
  padding: 0;
  border: none;
  border-radius: var(--radius-card);
  background: none;
  font: inherit;
  overflow: hidden;
  cursor: pointer;
}

.poster:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.poster:disabled {
  cursor: wait;
}

.poster__ghost {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  filter: blur(5px);
  opacity: 0.45;
  pointer-events: none;
  user-select: none;
}

.poster__readout {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
  border-radius: var(--radius-card);
  background: var(--bg-base);
}

.poster__line {
  display: block;
  height: 8px;
  border-radius: var(--radius-xs);
  background: var(--bg-overlay);
}

.poster__line--title {
  width: 34%;
  height: 12px;
}

.poster__bars {
  display: flex;
  align-items: flex-end;
  gap: var(--space-xs);
  height: 56px;
}

.poster__bar {
  flex: 1;
  background: var(--bg-overlay);
  border-radius: var(--radius-xs) var(--radius-xs) 0 0;
}

.poster__play {
  position: absolute;
  top: calc(50% - 12px);
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--bg-elevated);
  color: var(--text-primary);
  transition:
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.poster__play svg {
  margin-left: 3px;
}

.poster:hover:not(:disabled) .poster__play {
  color: var(--accent);
}

.poster:active:not(:disabled) .poster__play {
  transform: translate(-50%, -50%) scale(var(--press-scale));
}

.poster__hint {
  position: absolute;
  top: calc(50% + 34px);
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-secondary);
  transition: color var(--dur-fast) var(--ease-out);
}

.poster:hover:not(:disabled) .poster__hint {
  color: var(--text-primary);
}
</style>
