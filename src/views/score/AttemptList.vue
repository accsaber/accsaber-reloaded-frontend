<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import { attemptAccuracy, attemptLabel, attemptToken, xpSplit, type AccuracyRange, type Attempt, type AttemptFilters } from '@/utils/attempts'
import { formatAccuracy, formatFixed, formatFullDateTime } from '@/utils/formatters'
import { computed, shallowRef, watch } from 'vue'
import AttemptFilterButton from './AttemptFilterButton.vue'

const ROW_HEIGHT = 48

const props = defineProps<{
  attempts: Attempt[]
  shown: Attempt[]
  selected?: Attempt
  loading: boolean
  refreshing: boolean
  error: string | null
}>()

const emit = defineEmits<{
  select: [attempt: Attempt]
  preview: [attempt: Attempt | undefined]
}>()

const filters = defineModel<AttemptFilters>('filters', { required: true })
const range = defineModel<AccuracyRange | null>('range', { required: true })

const scores = computed(() => props.shown.flatMap(({ score }) => score ?? []))
const totalXp = computed(() => scores.value.reduce((sum, score) => sum + (score.xpGained ?? 0), 0))

const listHeight = computed(() => (props.loading ? undefined : `${props.attempts.length * ROW_HEIGHT}px`))

const selectedRow = shallowRef<HTMLElement | null>(null)

watch(selectedRow, (row) => {
  const list = row?.parentElement
  if (!row || !list) return
  const above = row.offsetTop < list.scrollTop
  const below = row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight
  if (above || below) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2
})
</script>

<template>
  <section class="attempts surface-card" aria-label="Attempts">
    <header class="attempts__header">
      <div>
        <h2 class="card-title">{{ loading ? 'Attempts' : `${shown.length} ${shown.length === 1 ? 'Attempt' : 'Attempts'}` }}</h2>
        <span class="attempts__xp caption">
          <template v-if="!loading">
            {{ formatFixed(totalXp, 1) }} XP in total
            <HintTooltip label="XP in total" :text="xpSplit(scores)" />
          </template>
        </span>
      </div>
      <AttemptFilterButton v-model:filters="filters" v-model:range="range" :attempts="attempts" />
    </header>
    <p v-if="!loading && !refreshing && attempts.length && !shown.length" class="attempts__empty caption" :style="{ height: listHeight }">No attempts match</p>
    <SwapList v-else class="attempts__list" :items="shown" :item-key="(attempt) => attempt.date" :loading="loading"
      :refreshing="refreshing" :placeholders="2" quick :style="{ height: listHeight }">
      <template #placeholder>
        <SkeletonLoader class="placeholder" :height="`${ROW_HEIGHT}px`" />
      </template>
      <template #default="{ item: attempt, swap }">
        <button v-bind="swap" :ref="(el) => { if (attempt === selected) selectedRow = el as HTMLElement | null }"
          type="button" class="attempts__row" :aria-pressed="attempt === selected" @click="emit('select', attempt)"
          @mouseenter="emit('preview', attempt)" @mouseleave="emit('preview', undefined)"
          @focus="emit('preview', attempt)" @blur="emit('preview', undefined)">
          <span class="attempts__text">
            <span class="attempts__label" :style="{ color: `var(${attemptToken(attempt)})` }">{{ attemptLabel(attempt) }}</span>
            <span class="caption">{{ formatFullDateTime(attempt.date) }}</span>
          </span>
          <span class="attempts__accuracy">{{ formatAccuracy(attemptAccuracy(attempt)) }}</span>
        </button>
      </template>
    </SwapList>
    <p v-if="error" class="attempts__error error-text">{{ error }}</p>
  </section>
</template>

<style scoped>
.attempts {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: var(--space-sm);
}

.attempts__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm) var(--space-sm);
}

.attempts__xp {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-height: 20px;
}

.attempts__list {
  position: relative;
  min-height: 0;
  overflow-y: auto;
}

.attempts__row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  height: 48px;
  padding: 0 var(--space-sm);
  border: 0;
  border-radius: var(--radius-btn);
  background: none;
  font: inherit;
  font-size: var(--text-body);
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.attempts__row:hover {
  background: var(--bg-elevated);
}

.attempts__row[aria-pressed='true'],
.attempts__row:active {
  background: var(--bg-overlay);
}

.attempts__row:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.attempts__text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.attempts__label,
.attempts__text .caption {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attempts__accuracy {
  font-family: var(--font-mono);
  font-weight: 500;
}

.attempts__empty {
  min-height: 0;
  padding: var(--space-sm);
}

.attempts__error {
  padding: var(--space-sm);
}
</style>
