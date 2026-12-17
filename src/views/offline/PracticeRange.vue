<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import StatBlock from '@/components/common/StatBlock.vue'
import { useElementCanvas } from '@/composables/useCanvasScene'
import type { PracticeScoreSubmission } from '@/types/api/practiceScores'
import { formatAccuracy } from '@/utils/formatters'
import { addLocalScore, loadLastName, loadLocalScores, saveLastName } from '@/utils/practiceScores'
import { computed, ref } from 'vue'
import { createPracticeRange, type GameSnapshot, type GameState, type RangeMode } from './practiceRange'

const MODE_TABS = [
  { key: 'zen', label: 'Zen' },
  { key: 'game', label: 'Minigame' },
]
const FRESH_GAME: GameSnapshot = { lives: 3, level: 1, score: 0, badCuts: 0, bombHits: 0, accuracy: 100 }

const canvasRef = ref<HTMLCanvasElement | null>(null)

const mode = ref<RangeMode>('zen')
const gameState = ref<GameState>('idle')

const zenCuts = ref(0)
const zenBad = ref(0)
const zenSum = ref(0)

const snap = ref(FRESH_GAME)

const playerName = ref(loadLastName())
const saved = ref(false)
const savedAt = ref('')
const topScores = ref<PracticeScoreSubmission[]>(loadLocalScores())

const scene = createPracticeRange((ev) => {
  if (ev.type === 'cut') {
    if (ev.good) {
      zenCuts.value += 1
      zenSum.value += ev.score
    } else {
      zenBad.value += 1
    }
  } else if (ev.type === 'game') {
    snap.value = ev.snapshot
  } else {
    snap.value = ev.snapshot
    gameState.value = 'over'
    saved.value = false
  }
})

useElementCanvas(canvasRef, scene)

const zenSliced = computed(() => zenCuts.value + zenBad.value > 0)
const stats = computed(() => {
  if (mode.value === 'game') {
    const { level, score, accuracy } = snap.value
    return [
      { label: 'Level', value: String(level) },
      { label: 'Score', value: score.toLocaleString() },
      { label: 'Accuracy', value: formatAccuracy(accuracy / 100, 1) },
    ]
  }
  const notes = zenCuts.value + zenBad.value
  return [
    { label: 'Cuts', value: String(zenCuts.value) },
    { label: 'Score', value: zenSum.value.toLocaleString() },
    { label: 'Accuracy', value: formatAccuracy(notes > 0 ? zenSum.value / (115 * notes) : null, 1) },
  ]
})
const hint =
  window.matchMedia('(pointer: coarse)').matches
    ? 'Swipe a bloq to slice it'
    : 'Slice a bloq with your cursor'

const localBest = computed(() => topScores.value[0] ?? null)
const top10 = computed(() => topScores.value.slice(0, 10))
const canSave = computed(() => {
  const name = playerName.value.trim()
  return name.length > 0 && name.length <= 24
})
function setMode(next: RangeMode) {
  if (mode.value === next) return
  mode.value = next
  snap.value = FRESH_GAME
  gameState.value = 'idle'
  scene.setMode(next)
}

function startGame() {
  snap.value = FRESH_GAME
  saved.value = false
  gameState.value = 'playing'
  scene.start()
}

function saveScore() {
  const s = snap.value
  if (!canSave.value || saved.value) return
  const name = playerName.value.trim()
  saveLastName(name)
  const entry: PracticeScoreSubmission = {
    id: crypto.randomUUID(),
    name,
    score: s.score,
    level: s.level,
    accuracy: Math.round(s.accuracy * 10) / 10,
    badCuts: s.badCuts,
    bombHits: s.bombHits,
    playedAt: new Date().toISOString(),
  }
  topScores.value = addLocalScore(entry)
  savedAt.value = entry.playedAt
  saved.value = true
}

function onPointer(e: PointerEvent) {
  const el = canvasRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  scene.pointerMove(e.clientX - rect.left, e.clientY - rect.top, performance.now())
}
</script>

<template>
  <section class="range" aria-label="Practice range">
    <header class="range__bar">
      <BaseTabs
        :tabs="MODE_TABS"
        :model-value="mode"
        variant="segmented"
        label="Range mode"
        @update:model-value="setMode($event as RangeMode)"
      />
      <div class="range__stats">
        <span v-if="mode === 'game'" class="range__lives" role="img" :aria-label="`${snap.lives} of 3 lives`">
          <svg
            v-for="i in 3"
            :key="i"
            class="range__heart"
            :class="{ 'range__heart--lost': i > snap.lives }"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M12 21C7 16.5 4 13.5 4 10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 3.5-3 6.5-8 11z"
            />
          </svg>
        </span>
        <StatBlock v-for="stat in stats" :key="stat.label" v-bind="stat" class="range__stat" />
      </div>
    </header>
    <div class="range__stage">
      <canvas
        ref="canvasRef"
        class="range__canvas"
        @pointerdown="onPointer"
        @pointermove="onPointer"
        @pointerleave="scene.pointerEnd()"
      />
      <p v-if="mode === 'zen' && !zenSliced" class="range__hint" aria-hidden="true">{{ hint }}</p>
      <div v-if="mode === 'game' && gameState === 'idle'" class="range__overlay">
        <p class="card-title">You have 3 lives</p>
        <p class="range__overlay-line">
          Misses, bad cuts and bombs take one away, hearts give one back. It gets faster too!
        </p>
        <p v-if="localBest" class="caption">
          Local best: {{ localBest.score.toLocaleString() }} by {{ localBest.name }}
        </p>
        <BaseButton variant="primary" @click="startGame">Start</BaseButton>
      </div>
      <div v-else-if="mode === 'game' && gameState === 'over'" class="range__overlay">
        <p class="card-title">Game over</p>
        <form v-if="!saved" class="range__save" @submit.prevent="saveScore">
          <BaseInput v-model="playerName" placeholder="Your name" maxlength="24" aria-label="Your name" />
          <BaseButton variant="primary" :disabled="!canSave">Save score</BaseButton>
        </form>
        <ol v-else class="range__board">
          <li
            v-for="(row, i) in top10"
            :key="row.playedAt + row.name"
            class="range__board-row"
            :class="{ 'range__board-row--own': row.playedAt === savedAt }"
          >
            <span class="range__board-rank">{{ i + 1 }}</span>
            <span class="range__board-name">{{ row.name }}</span>
            <span class="range__board-score">{{ row.score.toLocaleString() }}</span>
          </li>
        </ol>
        <BaseButton @click="startGame">Play again</BaseButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.range {
  border-radius: var(--radius-card);
  background: var(--bg-surface);
  overflow: hidden;
}

.range__bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-md);
  padding: var(--space-md);
}

.range__stats {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.range__stat {
  min-width: 72px;
  padding: 0;
  text-align: left;
}

.range__lives {
  display: inline-flex;
  gap: 3px;
}

.range__heart {
  width: 14px;
  height: 14px;
  fill: var(--success);
}

.range__heart--lost {
  fill: none;
  stroke: var(--text-tertiary);
  stroke-width: 2;
}

.range__stage {
  position: relative;
}

.range__canvas {
  display: block;
  width: 100%;
  height: clamp(280px, 40vh, 440px);
  cursor: crosshair;
  touch-action: none;
}

.range__hint {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: end center;
  padding-bottom: var(--space-sm);
  pointer-events: none;
  font-size: var(--text-caption);
  color: var(--text-tertiary);
}

.range__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  padding: var(--space-md);
  text-align: center;
  background: color-mix(in srgb, var(--bg-surface) 84%, transparent);
}

.range__overlay-line {
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.range__save {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.range__board {
  list-style: none;
  width: min(320px, 100%);
  min-height: 0;
  overflow-y: auto;
  padding-right: var(--space-sm);
  font-size: var(--text-caption);
}

.range__board-row {
  display: grid;
  grid-template-columns: 24px 1fr auto;
  gap: var(--space-sm);
  padding: 2px 0;
  color: var(--text-secondary);
}

.range__board-row--own {
  color: var(--text-primary);
  font-weight: 600;
}

.range__board-rank {
  text-align: right;
  color: var(--text-tertiary);
}

.range__board-name {
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.range__board-score {
  font-family: var(--font-mono);
}
</style>
