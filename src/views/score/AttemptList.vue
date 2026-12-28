<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import AttemptRow from '@/components/domain/AttemptRow.vue'
import { xpSplit, type AccuracyRange, type Attempt, type AttemptFilters } from '@/utils/attempts'
import { formatFixed } from '@/utils/formatters'
import { computed, shallowRef, watch, type ComponentPublicInstance } from 'vue'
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
        <AttemptRow v-bind="swap" :ref="(row) => { if (attempt === selected) selectedRow = (row as ComponentPublicInstance | null)?.$el ?? null }"
          :attempt="attempt" :selected="attempt === selected" @click="emit('select', attempt)"
          @mouseenter="emit('preview', attempt)" @mouseleave="emit('preview', undefined)"
          @focus="emit('preview', attempt)" @blur="emit('preview', undefined)" />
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

.attempts__empty {
  min-height: 0;
  padding: var(--space-sm);
}

.attempts__error {
  padding: var(--space-sm);
}
</style>
