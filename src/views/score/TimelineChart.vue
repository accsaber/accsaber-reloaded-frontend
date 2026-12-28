<script setup lang="ts">
import { chartAnimationDuration, readChartTheme, useLineChart } from '@/composables/useLineChart'
import { useThemeStore } from '@/stores/theme'
import { formatSongTime } from '@/utils/chartMetadata'
import { clamp } from '@/utils/math'
import { cssToken } from '@/utils/themeTokens'
import type { Chart, ChartConfiguration, LineElement } from 'chart.js'
import { ref, watch } from 'vue'
import type { Section } from './cuts'
import { AXIS_END, AXIS_WIDTH, type MarkKey, type TimelineLine, type TimelineMark, type TimelinePoint } from './timeline'

const props = defineProps<{
  lines: TimelineLine[]
  marks: TimelineMark[]
  view: Section
  format: (value: number) => string
  gains?: boolean
}>()

const TICK_STEPS = [1, 2, 5, 10, 15, 30, 60]
const MOST_TICKS = 8
const HALO = 6
const ICON_LINE = 2

const ICONS: Record<MarkKey, string> = {
  misses: 'M-4-4L4 4M4-4L-4 4',
  badCuts: 'M-4 5L4-5',
  bombHits: 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M0-6V6M-6 0H6M-4-4L4 4M4-4L-4 4',
  wallHits: 'M-2-6H2V6H-2Z',
  pauses: 'M-5-5H-3V5H-5ZM3-5H5V5H3Z',
}

const themeStore = useThemeStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const { render } = useLineChart(canvasRef)

function tint(token: string): string {
  return `color-mix(in srgb, ${cssToken(token)} 40%, transparent)`
}

function heightAt(points: TimelinePoint[], line: LineElement, x: number): number {
  const inside = clamp(x, points[0].x, points[points.length - 1].x)
  const exact = points.filter((point) => point.x === inside).pop()
  return (exact ?? (line.interpolate({ x: inside, y: 0 }, 'x') as TimelinePoint)).y
}

function readMarks(): { time: number; icon: Path2D; color: string }[] {
  const [min, max] = props.view
  return props.marks
    .filter(({ time }) => time >= min && time <= max)
    .map(({ key, time, token }) => ({ time, icon: new Path2D(ICONS[key]), color: cssToken(token) }))
}

function drawMarks(chart: Chart, marks: ReturnType<typeof readMarks>, surface: string) {
  const { data, dataset } = chart.getDatasetMeta(0)
  if (!data.length) return
  const { ctx } = chart
  const halos = new Path2D()
  const placed = marks.map(({ time, icon, color }) => {
    const x = chart.scales.x.getPixelForValue(time)
    const path = new Path2D()
    path.addPath(icon, new DOMMatrix().translate(x, heightAt(data as TimelinePoint[], dataset as LineElement, x)))
    halos.addPath(path)
    return { path, color }
  })
  ctx.save()
  ctx.lineWidth = HALO
  ctx.strokeStyle = surface
  ctx.stroke(halos)
  ctx.lineWidth = ICON_LINE
  for (const { path, color } of placed) {
    ctx.strokeStyle = ctx.fillStyle = color
    ctx.fill(path)
    ctx.stroke(path)
  }
  ctx.restore()
}

function marksAt(x: number): string[] {
  const times = props.lines[0].points.map((point) => point.x)
  const counts = new Map<string, number>()
  for (const { time, label } of props.marks) {
    const gap = Math.abs(time - x)
    if (times.every((other) => Math.abs(time - other) >= gap)) counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return [...counts].map(([label, count]) => (count > 1 ? `${label} x${count}` : label))
}

function buildChart(): ChartConfiguration<'line'> {
  const theme = readChartTheme()
  const [min, max] = props.view
  const marks = readMarks()
  const surface = cssToken('--bg-surface')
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
    plugins: [{ id: 'marks', afterDatasetsDraw: (chart) => drawMarks(chart, marks, surface) }],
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
            afterBody: ([item]) => (item ? marksAt(item.parsed.x ?? 0) : []),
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

watch([() => props.lines, () => props.marks, () => props.view, () => themeStore.theme],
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
