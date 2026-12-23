<script setup lang="ts">
import { chartAnimationDuration, readChartTheme, useLineChart } from '@/composables/useLineChart'
import { useThemeStore } from '@/stores/theme'
import type { PlayEndType } from '@/types/api/plays'
import { attemptAccuracy, attemptEnd, attemptLabel, attemptMistakes, attemptToken, xpSplit, type Attempt } from '@/utils/attempts'
import { formatAccuracy, formatFixed, formatFullDateTime, formatShortDate } from '@/utils/formatters'
import { clamp } from '@/utils/math'
import { cssToken } from '@/utils/themeTokens'
import type { ChartConfiguration, PointStyle } from 'chart.js'
import { computed, ref, watch } from 'vue'

export type AttemptMetric = 'accuracy' | 'xp'

const props = defineProps<{
  attempts: Attempt[]
  selected?: Attempt
  previewed?: Attempt
  metric: AttemptMetric
  apOf: (attempt: Attempt) => number | null
  apAt: (accuracy: number) => number | null
}>()

const emit = defineEmits<{
  select: [attempt: Attempt]
}>()

const POINT_STYLES: Record<PlayEndType, PointStyle> = {
  completed: 'circle',
  restarted: 'rectRot',
  quit: 'crossRot',
  failed: 'crossRot',
}

const FORMATS: Record<AttemptMetric, (value: number) => string> = {
  accuracy: (value) => formatAccuracy(value),
  xp: (value) => formatFixed(value, 0),
}

const MOST_TICKS = 6
const SMALLEST_POINT = 2
const LARGEST_POINT = 5
const SMALLEST_CROSS = 4

const themeStore = useThemeStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const { instance, render } = useLineChart(canvasRef)

const points = computed(() => {
  let earned = 0
  return [...props.attempts].reverse().flatMap((attempt) => {
    const xp = attempt.score?.xpGained
    earned += xp ?? 0
    const value = props.metric !== 'xp' ? attemptAccuracy(attempt) : xp == null ? null : earned
    return value == null ? [] : [{ attempt, value, end: attemptEnd(attempt) }]
  })
})

const lined = computed(() => points.value.map(({ end }) => props.metric === 'xp' || end === 'completed'))

const range = computed(() => {
  const finished = points.value.filter((_, i) => lined.value[i])
  const clean = finished.filter((point) => !attemptMistakes(point.attempt))
  const best = Math.max(...finished.map((point) => point.value))
  const fitClean = props.metric !== 'xp' && clean.length > 1 && clean.some((point) => point.value === best)
  const values = (fitClean ? clean : finished.length > 1 ? finished : points.value).map((point) => point.value)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const room = (high - low || Math.abs(high) * 0.02 || 1) * 0.1
  return { min: low - room, max: high + room }
})

const showAp = computed(() => props.metric === 'accuracy' && props.apAt(range.value.max) != null)

function tooltipLines({ attempt, value }: { attempt: Attempt; value: number }): string[] {
  const { score } = attempt
  return [
    `Accuracy: ${formatAccuracy(attemptAccuracy(attempt))}`,
    `AP: ${formatFixed(props.apOf(attempt), 2)}`,
    ...(props.metric === 'xp' ? [`Total XP: ${formatFixed(value, 1)}`] : []),
    ...(score?.xpGained ? [`XP: ${formatFixed(score.xpGained, 1)}`, xpSplit([score])] : []),
  ]
}

function buildChart(): ChartConfiguration<'line'> {
  const theme = readChartTheme()
  const { min, max } = range.value
  const line = cssToken('--text-secondary')
  const ticks = { color: theme.text, font: theme.font, maxTicksLimit: 6, includeBounds: false }
  const radius = clamp(canvasRef.value!.clientWidth / points.value.length, SMALLEST_POINT, LARGEST_POINT)
  const colors = points.value.map(({ attempt }) => cssToken(attemptToken(attempt)))
  return {
    type: 'line',
    data: {
      datasets: [
        {
          data: points.value.map(({ value }, x) => ({ x, y: clamp(value, min, max) })),
          showLine: false,
          clip: false,
          pointStyle: points.value.map((point) => POINT_STYLES[point.end]),
          pointRadius: points.value.map((point) => (point.attempt === props.selected ? 9 : point.end === 'completed' ? radius : Math.max(radius, SMALLEST_CROSS))),
          pointHoverRadius: 10,
          pointHoverBorderWidth: 3,
          pointHoverBorderColor: points.value.map((point, i) => (point.end === 'completed' ? cssToken('--text-primary') : colors[i])),
          pointBorderWidth: points.value.map((point) => (point.end === 'completed' ? Math.min(radius / 2, 2) : 2)),
          pointBorderColor: colors,
          pointBackgroundColor: points.value.map((point, i) => (point.end === 'completed' ? colors[i] : 'transparent')),
        },
        {
          data: points.value.flatMap(({ value }, x) => (lined.value[x] && value >= min ? [{ x, y: value }] : [])),
          cubicInterpolationMode: 'monotone',
          borderColor: line,
          backgroundColor: `color-mix(in srgb, ${line} 10%, transparent)`,
          fill: 'start',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: chartAnimationDuration() },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      onClick: (_, hits) => {
        const hit = hits.find((candidate) => candidate.datasetIndex === 0)
        if (hit) emit('select', points.value[hit.index].attempt)
      },
      plugins: {
        tooltip: {
          filter: (item) => item.datasetIndex === 0,
          displayColors: false,
          callbacks: {
            title: ([item]) => (item ? attemptLabel(points.value[item.dataIndex].attempt) : ''),
            beforeBody: ([item]) => (item ? formatFullDateTime(points.value[item.dataIndex].attempt.date) : ''),
            label: (item) => tooltipLines(points.value[item.dataIndex]),
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          min: -0.5,
          max: Math.max(points.value.length, 1) - 0.5,
          grid: { display: false },
          afterBuildTicks: (axis) => {
            const step = Math.ceil(points.value.length / MOST_TICKS)
            axis.ticks = points.value.flatMap((_, value) => (value % step ? [] : [{ value }]))
          },
          ticks: {
            maxRotation: 0,
            color: theme.text,
            font: theme.font,
            callback: (value) => formatShortDate(points.value[Number(value)].attempt.date),
          },
        },
        y: {
          min,
          max,
          grid: { color: theme.grid },
          ticks: { ...ticks, callback: (value) => FORMATS[props.metric](Number(value)) },
        },
        ap: {
          axis: 'y',
          position: 'right',
          display: showAp.value,
          min,
          max,
          grid: { display: false },
          ticks: { ...ticks, callback: (value) => `${formatFixed(props.apAt(Number(value)), 0)} AP` },
        },
      },
    },
  }
}

function highlight() {
  const index = points.value.findIndex(({ attempt }) => attempt === props.previewed)
  instance.value?.setActiveElements(index < 0 ? [] : [{ datasetIndex: 0, index }])
  instance.value?.render()
}

watch([points, showAp, () => props.selected, () => themeStore.theme],
  () => { void render(buildChart).then(highlight) }, { immediate: true })
watch(() => props.previewed, highlight)
</script>

<template>
  <div class="attempt-chart">
    <canvas ref="canvasRef" />
  </div>
</template>

<style scoped>
.attempt-chart {
  position: relative;
  height: 100%;
  min-width: 0;
  cursor: pointer;
}
</style>
