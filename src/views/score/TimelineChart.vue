<script setup lang="ts">
import { chartAnimationDuration, readChartTheme, useLineChart } from '@/composables/useLineChart'
import { useThemeStore } from '@/stores/theme'
import { cssToken } from '@/utils/themeTokens'
import type { ChartConfiguration } from 'chart.js'
import { ref, watch } from 'vue'
import type { Section } from './cuts'
import { AXIS_END, AXIS_WIDTH, formatSongTime, type TimelineLine } from './timeline'

const props = defineProps<{
  lines: TimelineLine[]
  view: Section
  format: (value: number) => string
  gains?: boolean
}>()

const TICK_STEPS = [1, 2, 5, 10, 15, 30, 60]
const MOST_TICKS = 8

const themeStore = useThemeStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const { render } = useLineChart(canvasRef)

function tint(token: string): string {
  return `color-mix(in srgb, ${cssToken(token)} 40%, transparent)`
}

function buildChart(): ChartConfiguration<'line'> {
  const theme = readChartTheme()
  const [min, max] = props.view
  const step = TICK_STEPS.find((seconds) => (max - min) / seconds <= MOST_TICKS) ?? 120
  return {
    type: 'line',
    data: {
      datasets: props.lines.map((line) => ({
        label: line.label,
        data: line.points,
        borderColor: cssToken(line.token),
        borderWidth: line.width,
        cubicInterpolationMode: 'monotone',
        pointRadius: 0,
        pointHoverRadius: 4,
        fill: props.gains && { target: 'origin', above: tint('--success'), below: tint('--error') },
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: chartAnimationDuration() },
      layout: { padding: { right: AXIS_END } },
      interaction: { mode: 'index', axis: 'x', intersect: false },
      plugins: {
        tooltip: {
          callbacks: {
            title: ([item]) => (item ? formatSongTime(item.parsed.x ?? 0) : ''),
            label: (item) => `${item.dataset.label}: ${props.format(item.parsed.y ?? 0)}`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          min,
          max,
          grid: { display: false },
          afterBuildTicks: (axis) => {
            const first = Math.ceil(min / step)
            axis.ticks = Array.from({ length: Math.floor(max / step) - first + 1 }, (_, i) => ({ value: (first + i) * step }))
          },
          ticks: {
            autoSkip: false,
            color: theme.text,
            font: theme.font,
            maxRotation: 0,
            callback: (value) => formatSongTime(Number(value)),
          },
        },
        y: {
          grid: { color: theme.grid },
          afterFit: (axis) => { axis.width = AXIS_WIDTH },
          ticks: { color: theme.text, font: theme.font, maxTicksLimit: 6, callback: (value) => props.format(Number(value)) },
        },
      },
    },
  }
}

watch([() => props.lines, () => props.view, () => themeStore.theme],
  () => { void render(buildChart) }, { immediate: true })
</script>

<template>
  <div class="timeline-chart">
    <canvas ref="canvasRef" />
  </div>
</template>

<style scoped>
.timeline-chart {
  position: relative;
  height: 100%;
  min-width: 0;
}
</style>
