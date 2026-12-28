<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import type { PlayDetailResponse, PlayNote } from '@/types/api/plays'
import { attemptAccuracy, attemptLabel, type Attempt } from '@/utils/attempts'
import { formatSection, formatSongTime } from '@/utils/chartMetadata'
import { formatAccuracy, formatCount, formatFixed, formatFullDateTime, formatSigned } from '@/utils/formatters'
import { computed, ref, watch } from 'vue'
import AttemptChart, { type AttemptMetric } from './AttemptChart.vue'
import { averageOf, HAND_TOKENS, inSection, scoreNotes, scoredAccuracy, type Section } from './cuts'
import NoteLanes from './NoteLanes.vue'
import SectionBrush from './SectionBrush.vue'
import TimelineChart from './TimelineChart.vue'
import { marksOf, type TimelineLine } from './timeline'

export type ScoreTab = 'song' | 'versus' | AttemptMetric

const props = defineProps<{
  attempts: Attempt[]
  selected?: Attempt
  previewed?: Attempt
  apOf: (attempt: Attempt) => number | null
  apAt: (accuracy: number) => number | null
  play: PlayDetailResponse | null
  notes: PlayNote[]
  sectionNotes: PlayNote[]
  rivals: Attempt[]
  rival?: Attempt
  rivalPlay: PlayDetailResponse | null
  rivalNotes: PlayNote[]
  loading: boolean
  refreshing: boolean
  watchable: boolean
  playhead: number | null
  missing: boolean
  error: string | null
}>()

const emit = defineEmits<{
  select: [attempt: Attempt]
  'update:rival': [date: string]
  watch: [time: number]
}>()

const tab = defineModel<ScoreTab>('tab', { required: true })
const section = defineModel<Section | null>('section', { required: true })

const TAB_GROUPS: { label: string; tabs: { key: ScoreTab; label: string }[] }[] = [
  { label: 'This Attempt', tabs: [{ key: 'song', label: 'Acc Over Time' }, { key: 'versus', label: 'Versus' }] },
  { label: 'All Attempts', tabs: [{ key: 'accuracy', label: 'Accuracy And AP' }, { key: 'xp', label: 'XP' }] },
]

const isPhone = useMediaQuery(PHONE_MEDIA_QUERY)

const metric = computed(() => (tab.value === 'accuracy' || tab.value === 'xp' ? tab.value : null))
const timed = computed(() => props.notes[0]?.time != null)
const lastNote = computed(() => props.notes[props.notes.length - 1]?.time ?? 0)
const duration = computed(() => Math.max(props.play?.play.finishedTime ?? 0, lastNote.value, 1))

const zoomed = ref<Section | null>(null)
const view = computed<Section>(() => zoomed.value ?? [0, duration.value])
const brushed = computed({
  get: () => section.value,
  set: (value) => { section.value = value ?? zoomed.value },
})

watch(section, (value) => { if (!value) zoomed.value = null })

const songLines = computed<TimelineLine[]>(() => {
  const points = props.play?.timeline?.points ?? []
  const line = (label: string, token: string, width: number, key: 'left' | 'right' | 'accuracy') => ({
    label, token, width, points: points.flatMap((point) => (point[key] == null ? [] : { x: Math.min(point.second + 1, lastNote.value), y: point[key] })),
  })
  return [
    line('Accuracy', '--text-primary', 3, 'accuracy'),
    line('Left', HAND_TOKENS[0], 1.5, 'left'),
    line('Right', HAND_TOKENS[1], 1.5, 'right'),
  ].filter((songLine) => songLine.points.length)
})

const scored = computed(() => scoreNotes(props.notes, props.play?.timeline))
const versus = computed(() => {
  const rival = scoreNotes(props.rivalNotes, props.rivalPlay?.timeline)
  const shared = scored.value.slice(0, rival.length)
  const best = shared.reduce((sum, own) => sum + own.best, 0)
  return shared.map(({ note, score }, i) => ({ note, gain: (score - rival[i].score) / best }))
})

const versusLines = computed<TimelineLine[]>(() => {
  let gained = 0
  const points = versus.value.map(({ note, gain }) => {
    gained += gain
    return { x: note.time ?? 0, y: gained }
  })
  return [{ label: 'Accuracy', token: '--text-primary', width: 2, points }]
})

const songMarks = computed(() => marksOf(props.notes, props.play?.timeline))

const versusMarks = computed(() => {
  const end = versus.value[versus.value.length - 1]?.note.time ?? 0
  return [
    ...marksOf(props.rivalNotes, props.rivalPlay?.timeline, 'Other attempt'),
    ...marksOf(props.notes, props.play?.timeline, 'This attempt'),
  ].filter(({ time }) => time <= end)
})

function brushedOnly<T extends { note: PlayNote }>(entries: T[]): T[] {
  return entries.filter(({ note }) => inSection(note, section.value))
}

const gained = computed(() => brushedOnly(versus.value).reduce((sum, { gain }) => sum + gain, 0))

const accuracy = computed(() => section.value || !props.selected
  ? scoredAccuracy(brushedOnly(scored.value))
  : attemptAccuracy(props.selected))

function formatGain(share: number): string {
  return `${formatSigned(share * 100, 2)}%`
}

const rivalOptions = computed(() => props.rivals.map((attempt) => ({
  value: attempt.date,
  label: `${attemptLabel(attempt)}, ${formatAccuracy(attemptAccuracy(attempt))}`,
  description: formatFullDateTime(attempt.date),
})))

const message = computed(() => {
  if (props.error) return props.error
  if (!timed.value) return 'This map has no song times'
  return tab.value === 'versus' && !versus.value.length ? 'No other attempt to compare' : null
})
</script>

<template>
  <section class="timeline surface-card">
    <header class="timeline__header">
      <div v-for="group in TAB_GROUPS" :key="group.label" class="timeline__group">
        <span class="field-label">{{ group.label }}</span>
        <BaseTabs v-model="tab" :tabs="group.tabs" variant="segmented" :label="group.label"
          :columns="isPhone ? group.tabs.length : undefined" :disabled-keys="missing ? ['song', 'versus'] : []" />
      </div>
      <BaseSelect class="timeline__rival" :class="{ 'timeline__rival--hidden': tab !== 'versus' || !rival }"
        :model-value="rival?.date ?? ''" :options="rivalOptions" @update:model-value="emit('update:rival', $event)" />
    </header>

    <div class="timeline__body" :class="{ refreshing }">
      <SkeletonLoader v-if="loading" height="100%" />
      <AttemptChart v-else-if="metric" :attempts="attempts" :selected="selected" :previewed="previewed" :metric="metric" :ap-of="apOf" :ap-at="apAt"
        @select="emit('select', $event)" />
      <p v-else-if="message" class="timeline__message" :class="{ 'error-text': error }">{{ message }}</p>
      <template v-else>
        <SectionBrush v-model="brushed" :view="view" :playhead="playhead" class="timeline__brush">
          <div class="timeline__chart">
            <TimelineChart v-if="tab === 'song'" :lines="songLines" :marks="songMarks" :view="view" :format="formatAccuracy" />
            <TimelineChart v-else :lines="versusLines" :marks="versusMarks" :view="view" :format="formatGain" gains />
          </div>
          <NoteLanes :notes="notes" :view="view" />
        </SectionBrush>
        <div class="timeline__section">
          <span>{{ section ? formatSection(section) : 'Whole song' }}</span>
          <span class="caption">{{ formatCount(sectionNotes.length) }} notes</span>
          <span v-if="tab === 'versus'" :class="gained < 0 ? 'timeline__worse' : 'timeline__better'">{{ formatGain(gained) }}</span>
          <template v-else>
            <span class="caption">{{ formatAccuracy(accuracy) }}</span>
            <span class="caption">Average cut {{ formatFixed(averageOf(sectionNotes), 1) }}</span>
          </template>
          <div v-if="section" class="timeline__actions">
            <BaseButton v-if="watchable" size="sm" @click="emit('watch', section[0])">Watch From {{ formatSongTime(section[0]) }}</BaseButton>
            <BaseButton v-if="section !== zoomed" size="sm" @click="zoomed = section">Zoom In</BaseButton>
            <BaseButton size="sm" @click="section = null">Whole Song</BaseButton>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.timeline {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
  height: 488px;
}

.timeline__header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-sm) var(--space-xl);
}

.timeline__group {
  display: grid;
  gap: var(--space-xs);
}

.timeline__rival {
  margin-left: auto;
}

.timeline__rival--hidden {
  visibility: hidden;
}

.timeline__body {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: var(--space-sm);
  min-height: 0;
}

.timeline__brush {
  display: flex;
  flex-direction: column;
}

.timeline__brush,
.timeline__chart {
  flex: 1;
  min-height: 0;
}

.timeline__message {
  margin: auto;
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.timeline__message.error-text {
  color: var(--error);
}

.timeline__section {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  height: var(--control-h);
  font-size: var(--text-body);
  color: var(--text-primary);
}

.timeline__better {
  color: var(--success);
}

.timeline__worse {
  color: var(--error);
}

.timeline__actions {
  display: flex;
  gap: var(--space-sm);
  margin-left: auto;
}

@media (max-width: 767px) {
  .timeline {
    height: 580px;
    padding-inline: var(--space-md);
  }

  .timeline__rival--hidden {
    display: none;
  }

  .timeline__header > * {
    width: 100%;
  }

  .timeline__section {
    gap: 0 var(--space-sm);
    white-space: nowrap;
    flex-wrap: wrap;
    align-content: start;
    height: calc(var(--control-h) * 2);
  }
}
</style>
