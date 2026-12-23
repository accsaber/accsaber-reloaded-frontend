<script setup lang="ts">
import BaseTabs from '@/components/common/BaseTabs.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { chartAnimationDuration, readChartTheme, useLineChart, type ChartTheme } from '@/composables/useLineChart'
import { useThemeStore } from '@/stores/theme'
import type { ChartMarker, ChartSeries, MetricType, Tab, TimeRange, TimeSeriesPoint } from '@/types/display'
import { DAY_MS, HOUR_MS, rangeWindowStart } from '@/utils/constants'
import type { ChartConfiguration, Plugin } from 'chart.js'
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  data?: TimeSeriesPoint[]
  metricLabel?: string
  accentColor?: string
  series?: ChartSeries[]
  availableMetrics?: { key: MetricType; label: string }[]
  selectedMetric?: MetricType
  selectedRange?: TimeRange
  invertY?: boolean
  formatValue?: (v: number) => string
  emptyMessage?: string
  loading?: boolean
  markers?: ChartMarker[]
}>()

interface ResolvedSeries {
  label: string
  points: TimeSeriesPoint[]
  color: string
  invertY: boolean
  formatValue?: (v: number) => string
}

const resolvedSeries = computed<ResolvedSeries[]>(() =>
  props.series?.length
    ? props.series.map((s) => ({
      label: s.label,
      points: s.points,
      color: s.color,
      invertY: !!s.invertY,
      formatValue: s.formatValue,
    }))
    : [{
      label: props.metricLabel ?? '',
      points: props.data ?? [],
      color: props.accentColor ?? '',
      invertY: !!props.invertY,
      formatValue: props.formatValue,
    }],
)

const emit = defineEmits<{
  'update:selectedMetric': [value: MetricType]
  'update:selectedRange': [value: TimeRange]
}>()

const themeStore = useThemeStore()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const { render } = useLineChart(canvasRef)
const isLoading = ref(true)

const timeRanges: Tab[] = [
  { key: '24h', label: '24h' },
  { key: '7d', label: '7d' },
  { key: '14d', label: '2w' },
  { key: '30d', label: '30d' },
  { key: '90d', label: '90d' },
  { key: '1y', label: '1y' },
  { key: 'all', label: 'All' },
]

const activeRange = computed(() => props.selectedRange ?? '30d')

const hasData = computed(() => resolvedSeries.value.some((s) => s.points.length > 0))

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return `${value}`
  return Number.isInteger(value) ? `${value}` : value.toFixed(2)
}

function clampToWindow(points: TimeSeriesPoint[], min: number): TimeSeriesPoint[] {
  const inside: TimeSeriesPoint[] = []
  let carried: TimeSeriesPoint | null = null
  for (const p of points) {
    if (p.timestamp >= min) inside.push(p)
    else if (!carried || p.timestamp > carried.timestamp) carried = p
  }
  return carried ? [{ ...carried, timestamp: min }, ...inside] : inside
}

function dataExtent(series: { points: TimeSeriesPoint[] }[]) {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const s of series) {
    for (const p of s.points) {
      if (p.timestamp < min) min = p.timestamp
      if (p.timestamp > max) max = p.timestamp
    }
  }
  return Number.isFinite(min) ? { min, max } : null
}

function timeDomain(series: { points: TimeSeriesPoint[] }[], windowMin: number, now: number) {
  const max = Math.max(now, dataExtent(series)?.max ?? now)
  return max - windowMin < HOUR_MS ? { min: max - HOUR_MS, max } : { min: windowMin, max }
}

interface PlacedMarker {
  x: number
  lines: string[]
  color: string
}

function placeMarkers(min: number, max: number, theme: ChartTheme): PlacedMarker[] {
  const placed: PlacedMarker[] = []
  for (const m of props.markers ?? []) {
    if (m.timestamp < min || m.timestamp > max) continue
    const color = m.tone === 'up' ? theme.up : m.tone === 'down' ? theme.down : theme.text
    placed.push({ x: m.timestamp, lines: m.lines, color })
  }
  return placed
}

function markerPlugin(markers: PlacedMarker[]): Plugin<'line'> {
  return {
    id: 'markers',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart
      ctx.save()
      ctx.lineWidth = 1
      for (const m of markers) {
        const x = Math.round(scales.x.getPixelForValue(m.x)) + 0.5
        ctx.strokeStyle = m.color
        ctx.fillStyle = m.color
        ctx.setLineDash([3, 3])
        ctx.beginPath()
        ctx.moveTo(x, chartArea.top + 6)
        ctx.lineTo(x, chartArea.bottom)
        ctx.stroke()
        ctx.fillRect(x - 3, chartArea.top, 6, 6)
      }
      ctx.restore()
    },
  }
}

function buildChart(): ChartConfiguration<'line'> {
  const theme = readChartTheme()

  const series = resolvedSeries.value
  const isMulti = series.length > 1
  const now = Date.now()
  const windowMin = rangeWindowStart(activeRange.value, dataExtent(series)?.min ?? now, now)

  const prepared = series.map((s, idx) => {
    const points = clampToWindow(s.points, windowMin)
    return {
      ...s,
      idx,
      points,
      color: s.color || theme.accent,
      axisId: isMulti ? `y${idx}` : 'y',
    }
  })

  const domain = timeDomain(prepared, windowMin, now)
  const spanMs = domain.max - domain.min

  const formatTick = (ts: number): string => {
    const d = new Date(ts)
    if (spanMs <= 36 * HOUR_MS) {
      return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    }
    if (spanMs <= 5 * DAY_MS) {
      return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric' })
    }
    if (spanMs <= 14 * DAY_MS) {
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    }
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' })
  }

  const formatTooltipTitle = (ts: number): string => {
    const d = new Date(ts)
    const date = d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
    if (spanMs > 14 * DAY_MS) return date
    return `${date}, ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
  }

  const markers = placeMarkers(domain.min, domain.max, theme)
  const markersBefore = (datasetIndex: number, dataIndex: number): string[] => {
    const data = prepared[datasetIndex]?.points ?? []
    const x = data[dataIndex]?.timestamp
    if (x == null) return []
    const prevX = dataIndex === 0 ? Number.NEGATIVE_INFINITY : data[dataIndex - 1].timestamp
    return markers.filter((m) => m.x > prevX && m.x <= x).flatMap((m) => m.lines)
  }

  const yScales = Object.fromEntries(prepared.map((s) => [s.axisId, {
    reverse: s.invertY,
    position: !isMulti || s.idx === 0 ? 'left' : 'right',
    display: !isMulti || s.idx < 2,
    grid: { color: theme.grid, drawOnChartArea: s.idx === 0 },
    ticks: {
      color: isMulti ? s.color : theme.text,
      font: theme.font,
      callback: (value: number | string) =>
        s.formatValue ? s.formatValue(value as number) : formatNumber(value as number),
    },
  }]))

  return {
    type: 'line',
    plugins: markers.length ? [markerPlugin(markers)] : [],
    data: {
      datasets: prepared.map((s) => ({
        label: s.label,
        data: s.points.map((p) => ({ x: p.timestamp, y: p.value })),
        borderColor: s.color,
        backgroundColor: `color-mix(in srgb, ${s.color} 10%, transparent)`,
        fill: isMulti ? false : s.invertY ? 'start' : true,
        yAxisID: s.axisId,
        spanGaps: true,
        tension: 0.3,
        pointRadius: s.points.length < 50 ? 3 : 0,
        pointHoverRadius: 5,
        borderWidth: 2,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: chartAnimationDuration() },
      interaction: {
        mode: 'index',
        axis: 'x',
        intersect: false,
      },
      plugins: {
        tooltip: {
          callbacks: {
            title: (items) => {
              const ts = items[0]?.parsed.x
              return ts != null ? formatTooltipTitle(ts) : ''
            },
            label: (item) => {
              const s = prepared[item.datasetIndex]
              const y = item.parsed.y ?? 0
              const val = s?.formatValue ? s.formatValue(y) : formatNumber(y)
              return isMulti ? `${s?.label}: ${val}` : val
            },
            afterLabel: () => '',
            footer: (items) => {
              const first = items[0]
              return first ? markersBefore(first.datasetIndex, first.dataIndex) : []
            },
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          min: domain.min,
          max: domain.max,
          grid: { color: theme.grid },
          ticks: {
            color: theme.text,
            font: theme.font,
            maxTicksLimit: 8,
            maxRotation: 0,
            autoSkip: true,
            callback: (value: number | string) => formatTick(value as number),
          },
        },
        ...yScales,
      },
    },
  }
}

async function loadChart() {
  await render(buildChart).catch(() => undefined)
  isLoading.value = false
}

watch([
  () => props.data,
  () => props.series,
  () => props.accentColor,
  () => props.selectedRange,
  () => props.markers,
  () => themeStore.theme,
], () => {
  loadChart()
}, { immediate: true })
</script>

<template>
  <div class="chart-container">
    <div class="chart-container__controls">
      <BaseTabs v-if="availableMetrics?.length && selectedMetric" variant="segmented" label="Metric"
        :tabs="availableMetrics.map((m) => ({ key: m.key, label: m.label }))" :model-value="selectedMetric"
        @update:model-value="emit('update:selectedMetric', $event as MetricType)" />
      <BaseTabs variant="segmented" label="Time range" :tabs="timeRanges" :model-value="activeRange"
        @update:model-value="emit('update:selectedRange', $event as TimeRange)" />
    </div>
    <div class="chart-container__canvas-wrap">
      <SkeletonLoader v-if="isLoading || loading" height="100%" />
      <div v-else-if="!hasData" class="chart-container__empty">
        {{ emptyMessage ?? 'No scores could be found with the timeframe selected.' }}
      </div>
      <canvas ref="canvasRef" :class="{ 'chart-container__canvas--hidden': isLoading || loading || !hasData }" />
    </div>
  </div>
</template>

<style scoped>
.chart-container {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.chart-container__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.chart-container__canvas-wrap {
  position: relative;
  height: 240px;
}

.chart-container__canvas-wrap canvas {
  width: 100% !important;
  height: 100% !important;
}

.chart-container__canvas-wrap .chart-container__canvas--hidden {
  display: none !important;
}

.chart-container__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-secondary);
  font-size: var(--text-body);
}
</style>
