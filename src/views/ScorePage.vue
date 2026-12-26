<script setup lang="ts">
import ComplexityBadge from '@/components/domain/ComplexityBadge.vue'
import DifficultyBadge from '@/components/domain/DifficultyBadge.vue'
import MapHero from '@/components/domain/MapHero.vue'
import { useAppearance } from '@/composables/useAppearance'
import { usePageMeta } from '@/composables/usePageMeta'
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import type { Attempt } from '@/utils/attempts'
import { buildDifficultyRoute } from '@/utils/mapRoute'
import { pickCoverFallback, pickCoverUrl } from '@/utils/media'
import { isEmbeddable, resolveReplayChain } from '@/utils/replay'
import { tokenMs } from '@/utils/themeTokens'
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'
import AttemptList from './score/AttemptList.vue'
import AttemptSummary from './score/AttemptSummary.vue'
import CutPoints from './score/CutPoints.vue'
import { inSection, isAt, SWING_MISSING, type GridPosition } from './score/cuts'
import HandGrid from './score/HandGrid.vue'
import ReplayPlayer, { type ReplayStart } from './score/ReplayPlayer.vue'
import ScorePlayer from './score/ScorePlayer.vue'
import ScoreTimeline, { type ScoreTab } from './score/ScoreTimeline.vue'
import SwingDirections from './score/SwingDirections.vue'
import { useScorePage } from './score/useScorePage'

const authStore = useAuthStore()
const categoryStore = useCategoryStore()
const { primaryReplayService, fallbackReplayService } = useAppearance()

const {
  map, difficulty, player, level, equipped, category, loading, failed, attemptsError,
  filters, accuracyRange, filteredAttempts, filtering, filterError,
  attempts, best, selected, select, apOf, apAt,
  play, notes, playLoading, playError, section, sectionNotes, unscoredPublic,
  rivals, rival, rivalDate, rivalPlay, rivalNotes, rivalError, pairs, loadRival,
  downloadingReplay, replayError, downloadReplay,
} = useScorePage()

const watchable = computed(() => {
  const attemptPlay = selected.value?.play
  return !!attemptPlay?.hasReplay && (attemptPlay.scored || !!unscoredPublic.value)
})
const replays = computed(() => {
  const { score, play: attemptPlay } = selected.value ?? {}
  const ownPlay = watchable.value ? { userId: player.value!.id, endedAt: attemptPlay!.endedAt } : undefined
  return resolveReplayChain({ ...score, ownPlay }, primaryReplayService.value, fallbackReplayService.value)
})
const embedded = computed(() => (watchable.value ? replays.value.find(isEmbeddable) : undefined))
const unwatchable = computed(() => {
  if (!selected.value || embedded.value) return ''
  if (!selected.value.play?.hasReplay) return 'No replay was saved'
  if (unscoredPublic.value !== false) return ''
  return player.value?.id === authStore.userId ? 'Set Unfinished plays to public in Settings to watch this' : 'This replay is private'
})
const replayStart = shallowRef<ReplayStart | null>(null)
const replayTime = ref<number | null>(null)
const replayPlayer = ref<InstanceType<typeof ReplayPlayer> | null>(null)

const cutsMissing = computed(() => !loading.value && !playLoading.value && !playError.value && !notes.value.length)
const pickedTab = ref<ScoreTab>('song')
const tab = computed<ScoreTab>({
  get: () => (cutsMissing.value && (pickedTab.value === 'song' || pickedTab.value === 'versus') ? 'accuracy' : pickedTab.value),
  set: (value) => { pickedTab.value = value },
})

const song = computed(() => map.value && { ...map.value, beatsaverCode: null })
const accent = computed(() => categoryStore.getAccent(category.value))
const mapRoute = computed(() => map.value && difficulty.value
  ? buildDifficultyRoute({ ...difficulty.value, beatsaverCode: map.value.beatsaverCode })
  : undefined)

const busiest = computed<GridPosition>(() => {
  const counts = new Map<string, { position: GridPosition; count: number }>()
  for (const { hand, x, y } of notes.value) {
    const key = `${hand}${x}${y}`
    const entry = counts.get(key) ?? { position: { hand, x, y }, count: 0 }
    entry.count++
    counts.set(key, entry)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.position ?? { hand: 0, x: 1, y: 0 }
})
const picked = ref<GridPosition | null>(null)
const previewed = ref<GridPosition | null>(null)
let previewTimer: ReturnType<typeof setTimeout> | undefined
const previewedAttempt = shallowRef<Attempt>()
const position = computed(() => picked.value ?? busiest.value)
const pickedNotes = computed(() => {
  const box = picked.value
  return box ? sectionNotes.value.filter((note) => isAt(note, box)) : sectionNotes.value
})

function preview(box: GridPosition | null) {
  clearTimeout(previewTimer)
  if (box) previewed.value = box
  else previewTimer = setTimeout(() => { previewed.value = null }, tokenMs('--dur-enter'))
}

onUnmounted(() => clearTimeout(previewTimer))

function togglePick(box: GridPosition) {
  picked.value = picked.value && isAt(picked.value, box) ? null : box
}

const gridPairs = computed(() =>
  tab.value === 'versus' && pairs.value.length ? pairs.value.filter(({ note }) => inSection(note, section.value)) : null)

usePageMeta({
  title: computed(() => map.value && player.value ? `${player.value.name} on ${map.value.songName} | AccSaber` : undefined),
})

watch([tab, rival], () => { if (tab.value === 'versus') void loadRival() })
watch(() => selected.value?.date, () => { replayStart.value = null })
watch(map, () => {
  pickedTab.value = 'song'
  picked.value = null
})
</script>

<template>
  <div class="score-page hero-column" :style="{ '--page-accent': accent }">
    <h1 v-if="failed" class="score-page__missing">Score Not Found</h1>
    <template v-else>
      <MapHero :song="song" :to="mapRoute" :cover-url="pickCoverUrl(map)" :cover-fallback="pickCoverFallback(map)">
        <template v-if="difficulty" #meta>
          <span class="score-page__category">{{ categoryStore.getCategoryInfo(category)?.name }}</span>
          <DifficultyBadge :difficulty="difficulty.difficulty" />
          <ComplexityBadge v-if="difficulty.complexity != null" :complexity="difficulty.complexity" />
          <span v-if="difficulty.characteristic !== 'Standard'" class="caption">{{ difficulty.characteristic }}</span>
        </template>
        <template #side>
          <ScorePlayer :user="player" :level="level" :equipped="equipped" />
        </template>
      </MapHero>

      <div class="score-page__body">
        <AttemptList class="score-page__attempts" v-model:filters="filters" v-model:range="accuracyRange" :attempts="attempts"
          :shown="filteredAttempts" :selected="selected" :loading="loading" :refreshing="filtering" :error="attemptsError ?? filterError" @select="select" @preview="previewedAttempt = $event" />

        <div class="score-page__attempt">
          <AttemptSummary :attempt="selected" :best="best" :ap="selected ? apOf(selected) : null" :play="play"
            :replays="replays" :embedded="embedded" :unwatchable="unwatchable" :watching="!!replayStart" @watch="replayStart = replayStart ? null : { time: 0 }"
            :downloading="downloadingReplay" :download-error="replayError" @download="downloadReplay" />
          <div>
            <Transition name="collapse" @after-enter="replayPlayer?.show()">
              <div v-if="replayStart && embedded" class="collapsible">
                <ReplayPlayer ref="replayPlayer" class="score-page__replay" :replay="embedded" :start="replayStart" @progress="replayTime = $event" />
              </div>
            </Transition>
            <ScoreTimeline v-model:tab="tab" v-model:section="section" :attempts="attempts" :selected="selected" :previewed="previewedAttempt" :ap-of="apOf" :ap-at="apAt"
              :playhead="replayStart && replayTime"
              :play="play" :notes="notes" :section-notes="sectionNotes" :rivals="rivals" :rival="rival" :rival-play="rivalPlay" :rival-notes="rivalNotes"
              :loading="loading || (playLoading && !play)" :refreshing="playLoading" :watchable="watchable" :missing="cutsMissing" :error="playError ?? (tab === 'versus' ? rivalError : null)" @select="select"
              @update:rival="rivalDate = $event" @watch="replayStart = { time: $event }" />
          </div>
          <div>
            <Transition name="collapse">
              <div v-if="cutsMissing" class="collapsible">
                <p class="score-page__no-cuts surface-card">{{ SWING_MISSING }}</p>
              </div>
            </Transition>
            <Transition name="collapse">
              <div v-if="!cutsMissing" class="collapsible">
                <div class="score-page__cuts">
                  <HandGrid v-for="hand in [0, 1]" :key="hand" :hand="hand" :notes="sectionNotes" :pairs="gridPairs"
                    :picked="picked" @pick="togglePick" @preview="preview" />
                  <SwingDirections :notes="sectionNotes" :position="previewed ?? position" />
                  <CutPoints :notes="pickedNotes" :counts="section || picked ? undefined : play?.cuts" />
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.score-page {
  --accent: var(--page-accent, var(--accent-overall));
  position: relative;
}

.score-page__missing {
  text-align: center;
}

.score-page__no-cuts {
  font-size: var(--text-body);
  text-align: center;
  color: var(--text-secondary);
}

.score-page__category {
  font-weight: 600;
  color: var(--accent);
}

.score-page__body {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-md);
}

.score-page__attempts {
  --room: calc(var(--navbar-height) + var(--space-md));
  position: sticky;
  top: var(--room);
  max-height: calc(100vh - var(--room) - var(--space-md));
}

.score-page__attempt,
.score-page__cuts {
  display: grid;
  gap: var(--space-md);
  min-width: 0;
}

.score-page__replay {
  padding-bottom: var(--space-md);
}

.score-page__cuts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 1100px) {
  .score-page__body {
    grid-template-columns: minmax(0, 1fr);
  }

  .score-page__attempts {
    position: static;
    max-height: 280px;
  }
}

@media (max-width: 767px) {
  .score-page__cuts {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
