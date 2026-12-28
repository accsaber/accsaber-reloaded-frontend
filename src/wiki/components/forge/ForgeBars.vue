<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  values: (number | null)[]
  highlightIndex: number
  caption: string
  decimals?: number
  markerValue?: number | null
  markerLabel?: string
  lowerIsBetter?: boolean
}>()

const FULL_LABELS_MAX = 16
const LABEL_ROOM = 0.15
const BAR_MAX_PCT = 78
const BAR_MIN_PCT = 12

const range = computed(() => {
  const values = props.values.filter((value) => value !== null)
  const pool = props.markerValue ? [...values, props.markerValue] : values
  const lo = Math.min(...pool)
  const hi = Math.max(...pool)
  return { lo, span: Math.max(hi - lo, 0) }
})

const heightPct = (value: number | null) => {
  if (value === null) return 0
  const { lo, span } = range.value
  if (span === 0) return (BAR_MIN_PCT + BAR_MAX_PCT) / 2
  const share = (value - lo) / span
  return BAR_MIN_PCT + (props.lowerIsBetter ? 1 - share : share) * (BAR_MAX_PCT - BAR_MIN_PCT)
}

const dense = computed(() => props.values.length > FULL_LABELS_MAX)

const showLabel = (index: number) => {
  if (!dense.value || index === props.highlightIndex) return true
  const isEnd = index === 0 || index === props.values.length - 1
  return isEnd && Math.abs(index - props.highlightIndex) > props.values.length * LABEL_ROOM
}
</script>

<template>
  <div class="bars">
    <div class="bars__row" :class="{ 'bars__row--dense': dense }">
      <span v-for="(value, index) in values" :key="index" class="bars__col">
        <span
          v-if="showLabel(index)"
          class="bars__value"
          :class="{ 'bars__value--highlight': index === highlightIndex }"
          :style="{ bottom: `${heightPct(value)}%` }"
        >
          {{ value?.toFixed(decimals ?? 0) ?? '-' }}
        </span>
        <span
          class="bars__bar"
          :class="{ 'bars__bar--highlight': index === highlightIndex }"
          :style="{ height: `${heightPct(value)}%` }"
        />
      </span>
      <div
        v-if="markerValue"
        class="bars__marker"
        :style="{ bottom: `${heightPct(markerValue)}%` }"
      >
        <span class="bars__marker-label">{{ markerLabel }}</span>
      </div>
    </div>
    <p class="caption bars__caption">{{ caption }}</p>
  </div>
</template>

<style scoped>
.bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.bars__row {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 3px;
  height: 104px;
  padding: 0 var(--space-sm);
  border-radius: var(--radius-btn);
  background: var(--bg-base);
}

.bars__row--dense {
  gap: 1px;
}

.bars__col {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-end;
}

.bars__bar {
  width: 100%;
  background: var(--bg-overlay);
  border-radius: var(--radius-xs) var(--radius-xs) 0 0;
}

.bars__bar--highlight {
  background: var(--accent);
}

.bars__value {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 2px;
  padding: 0 2px;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  line-height: 1;
  color: var(--text-tertiary);
  white-space: nowrap;
  background: var(--bg-base);
  z-index: 1;
}

.bars__row--dense .bars__col:first-child .bars__value {
  left: 0;
  transform: none;
}

.bars__row--dense .bars__col:last-of-type .bars__value {
  right: 0;
  left: auto;
  transform: none;
}

.bars__value--highlight {
  color: var(--accent);
  font-weight: 700;
}

.bars__marker {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--text-secondary);
}

.bars__marker-label {
  position: absolute;
  right: var(--space-sm);
  bottom: 2px;
  padding: 0 3px;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
  background: var(--bg-base);
}

.bars__caption {
  margin: 0;
}
</style>
