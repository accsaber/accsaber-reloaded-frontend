<script setup lang="ts">
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useRowSwap } from '@/composables/useRowSwap';
import type { SortState, TableColumn } from '@/types/display';
import { formatSortGlyph } from '@/utils/formatters';
import { columnWidth, tableCardQuery, tableNaturalWidth } from '@/utils/tableLayout';
import { computed, useSlots } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { useRouter } from 'vue-router';
import BaseSelect from './BaseSelect.vue';
import DataTableCardFallback from './DataTableCardFallback.vue';
import SkeletonLoader from './SkeletonLoader.vue';
import SortDirectionToggle from './SortDirectionToggle.vue';

const props = defineProps<{
  columns: TableColumn[]
  rows: Record<string, unknown>[]
  sortState?: SortState
  rowClickable?: boolean
  rowTo?: (row: Record<string, unknown>) => RouteLocationRaw | undefined
  rowKey?: string | ((row: Record<string, unknown>, index: number) => string | number)
  loading?: boolean
  loadingRows?: number
  rowHeight?: number | ((index: number) => number)
  emptyMessage?: string
  rowClass?: (row: Record<string, unknown>, index: number) => string | Record<string, boolean> | undefined
  dense?: boolean
  refreshing?: boolean
}>()

const emit = defineEmits<{
  sort: [key: string]
  rowClick: [row: Record<string, unknown>, index: number]
}>()

const router = useRouter()
const slots = useSlots()
const minWidth = computed(() => tableNaturalWidth(props.columns) + 'px')
const dense = computed(() => props.dense || props.columns.length >= 13)
const mobile = useMediaQuery(() => tableCardQuery(props.columns))
let shape = columnShape()

function columnShape(): string {
  return props.columns.map((col) => col.key).join()
}

function restarts(): boolean {
  const restart = shape !== columnShape()
  shape = columnShape()
  return restart
}

const { shown, cascade, isStale, isPlaceholder, renderKey } = useRowSwap(() => props.rows, {
  key: resolveRowKey,
  restart: restarts,
  refreshing: () => props.refreshing,
  loading: () => props.loading,
  placeholders: () => props.loadingRows ?? 5,
})
const rowHrefs = computed(() => shown.value.map((row) => (isPlaceholder(row) ? undefined : resolveRowHref(row))))

function resolveRowKey(row: Record<string, unknown>, index: number): string | number {
  if (!props.rowKey) return index
  if (typeof props.rowKey === 'function') return props.rowKey(row, index)
  return (row[props.rowKey] as string | number) ?? index
}

function resolveRowHref(row: Record<string, unknown>): string | undefined {
  const route = props.rowTo?.(row)
  if (!route) return undefined
  return router.resolve(route).href
}

function handleRowClick(row: Record<string, unknown>, index: number, event: MouseEvent) {
  if (props.rowTo) {
    const route = props.rowTo(row)
    if (!route) return
    if (event.ctrlKey || event.metaKey) return
    event.preventDefault()
    router.push(route)
  } else if (props.rowClickable) {
    emit('rowClick', row, index)
  }
}

function heightOf(index: number): string | undefined {
  return typeof props.rowHeight === 'function' ? `${props.rowHeight(index)}px` : undefined
}

function cellText(col: TableColumn, row: Record<string, unknown>): unknown {
  return col.format ? col.format(row[col.key], row) : row[col.key]
}

function handleSort(col: TableColumn) {
  if (col.sortable) emit('sort', col.key)
}

const sortOptions = computed(() =>
  props.columns
    .filter((col) => col.sortable)
    .map((col, index) => ({ value: col.key, label: col.sortLabel ?? col.label, rank: col.sortRank ?? Infinity, index }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index),
)

function pickSort(key: string) {
  if (key !== props.sortState?.key) emit('sort', key)
}

function sortIcon(col: TableColumn): string {
  if (!col.sortable) return ''
  return formatSortGlyph(props.sortState?.key === col.key ? props.sortState.direction : null)
}
</script>

<template>
  <div class="data-table-wrapper" :aria-busy="loading"
    :style="typeof rowHeight === 'number' ? { '--row-h': `${rowHeight}px` } : undefined">
    <div v-if="!mobile" class="data-table-scroll">
      <table class="data-table" :class="{ 'data-table--dense': dense }" :style="{ minWidth }">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" class="data-table__th" :class="{
              'data-table__th--sortable': col.sortable,
              'data-table__th--mono': col.mono,
              [`data-table__th--${col.align ?? 'left'}`]: true,
            }" :style="col.width && !col.flex ? { width: `${columnWidth(col)}px` } : undefined" @click="handleSort(col)">
              <svg v-if="col.icon" class="data-table__th-icon" width="14" height="14" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                stroke-linejoin="round" role="img" :aria-label="col.label">
                <title>{{ col.label }}</title>
                <path :d="col.icon" />
              </svg>
              <template v-else>{{ col.label }}</template>
              <span v-if="col.sortable" class="data-table__sort-icon">{{ sortIcon(col) }}</span>
            </th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="row" class="stagger" :style="{ '--n': shown.length }">
          <template v-if="shown.length === 0">
            <tr key="empty">
              <td :colspan="columns.length" class="data-table__empty">
                <slot name="empty">
                  {{ emptyMessage ?? 'No data available' }}
                </slot>
              </td>
            </tr>
          </template>
          <template v-for="(row, index) in shown" v-else :key="renderKey(row, index)">
            <tr v-if="isPlaceholder(row)" class="data-table__row placeholder"
              :class="{ 'data-table__row--alt': index % 2 === 1 }" :style="{ '--row-h': heightOf(index) }"
              aria-hidden="true">
              <td v-for="col in columns" :key="col.key" class="data-table__td">
                <SkeletonLoader variant="text" />
              </td>
            </tr>
            <tr v-else class="data-table__row reveal-host"
              :class="[{
                'data-table__row--clickable': rowClickable || !!rowTo,
                'data-table__row--alt': index % 2 === 1,
                stale: isStale(index),
              }, rowClass?.(row, index)]"
              :style="{ '--i': cascade ? index : 0, '--row-h': heightOf(index) }"
              @click="handleRowClick(row, index, $event)">
              <td v-for="col in columns" :key="col.key" class="data-table__td" :class="[{
                'data-table__td--mono': col.mono,
                [`data-table__td--${col.align ?? 'left'}`]: true,
                'data-table__td--linked': !!rowHrefs[index] && !col.noLink,
              }, col.cellClass?.(row[col.key], row)]">
                <a v-if="rowHrefs[index] && !col.noLink" :href="rowHrefs[index]" class="data-table__cell-link" tabindex="-1">
                  <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]" :index="index">
                    {{ cellText(col, row) }}
                  </slot>
                </a>
                <slot v-else :name="`cell-${col.key}`" :row="row" :value="row[col.key]" :index="index">
                  {{ cellText(col, row) }}
                </slot>
              </td>
            </tr>
          </template>
        </TransitionGroup>
      </table>
    </div>

    <div v-if="mobile && sortState && sortOptions.length > 0" class="data-table__sort">
      <BaseSelect class="data-table__sort-select" :model-value="sortState.key" :options="sortOptions"
        placeholder="Sort by" @update:model-value="pickSort" />
      <SortDirectionToggle :direction="sortState.direction" @toggle="emit('sort', sortState.key)" />
    </div>

    <div v-if="mobile" class="data-table-cards stagger" :style="{ '--n': shown.length }">
      <div v-if="shown.length === 0" class="data-table__empty-card">
        <slot name="empty">{{ emptyMessage ?? 'No data available' }}</slot>
      </div>
      <template v-for="(row, index) in shown" v-else :key="renderKey(row, index)">
        <SkeletonLoader v-if="isPlaceholder(row)" class="placeholder" :style="{ '--row-h': heightOf(index) }"
          height="var(--row-h)" />
        <div v-else-if="slots['mobile-card']" class="data-table-cards__custom" :class="{ stale: isStale(index) }"
          :style="{ '--i': cascade ? index : 0 }">
          <slot name="mobile-card" :row="row" :index="index" />
        </div>
        <DataTableCardFallback v-else :columns="columns" :row="row" :clickable="rowClickable"
          :class="{ stale: isStale(index) }" :style="{ '--i': cascade ? index : 0 }"
          @click="emit('rowClick', row, index)">
          <template v-for="col in columns" :key="col.key" #[`cell-${col.key}`]="slotProps">
            <slot :name="`cell-${col.key}`" :row="slotProps.row" :value="slotProps.value" :index="index">
              {{ cellText(col, slotProps.row) }}
            </slot>
          </template>
        </DataTableCardFallback>
      </template>
    </div>
  </div>
</template>

<style scoped>
.data-table-scroll {
  overflow-x: auto;
  overflow-y: hidden;
}

.data-table-wrapper {
  --row-h: 48px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.data-table__th,
.data-table__td,
.data-table__cell-link {
  overflow: hidden;
  text-overflow: ellipsis;
}

.data-table__td,
.data-table__cell-link {
  white-space: nowrap;
}

.data-table__th {
  position: sticky;
  top: 0;
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-base);
  color: var(--text-secondary);
  font-size: var(--text-caption);
  font-weight: 600;
  white-space: nowrap;
  z-index: 1;
}

.data-table__th--sortable {
  cursor: pointer;
  user-select: none;
}

.data-table__th--sortable:hover {
  color: var(--text-primary);
}

.data-table__th--left {
  text-align: left;
}

.data-table__th--center {
  text-align: center;
}

.data-table__th--right {
  text-align: right;
}

.data-table__th--mono {
  font-family: var(--font-mono);
}

.data-table__th-icon {
  display: inline-block;
  vertical-align: middle;
}

.data-table__sort-icon {
  margin-left: var(--space-xs);
  font-size: 0.7rem;
}

.data-table__row {
  height: var(--row-h);
  background: var(--bg-surface);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    opacity var(--dur-fast) var(--ease-out);
}

.data-table__row.stale {
  transition-delay: var(--dur-fast);
}

.data-table__row > :first-child {
  transition: box-shadow var(--dur-fast) var(--ease-out);
}

.row-move {
  transition:
    transform var(--dur-enter) var(--ease-in-out),
    background-color var(--dur-fast) var(--ease-out);
}

.row-enter-active {
  transition: opacity var(--dur-enter) var(--ease-out);
}

.row-enter-from {
  opacity: 0;
}

.row-leave-active {
  display: none;
  transition: none;
}

.data-table__row--alt {
  background: var(--bg-elevated);
}

.data-table__row--clickable {
  cursor: pointer;
}

.data-table__row--clickable:hover {
  background: color-mix(in srgb, var(--bg-elevated) 80%, var(--accent) 5%);
}

.data-table__row--clickable:hover > :first-child {
  box-shadow: inset 2px 0 0 var(--accent);
}

.data-table__td {
  padding: var(--space-sm) var(--space-md);
  font-size: var(--text-body);
  color: var(--text-primary);
  vertical-align: middle;
}

.data-table__td--linked {
  padding: 0;
}

.data-table--dense .data-table__th,
.data-table--dense .data-table__td,
.data-table--dense .data-table__cell-link {
  padding-inline: calc(var(--space-sm) * 1.25);
}

.data-table--dense .data-table__td--linked {
  padding-inline: 0;
}

.data-table__cell-link {
  display: block;
  padding: var(--space-sm) var(--space-md);
  color: inherit;
  text-decoration: none;
}

.data-table__td--left {
  text-align: left;
}

.data-table__td--center {
  text-align: center;
}

.data-table__td--right {
  text-align: right;
}

.data-table__td--mono {
  font-family: var(--font-mono);
}

.data-table__empty {
  padding: var(--space-3xl) var(--space-md);
  text-align: center;
  color: var(--text-secondary);
}

.data-table__empty-card {
  padding: var(--space-3xl) var(--space-md);
  text-align: center;
  color: var(--text-secondary);
}

.data-table-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.data-table__sort {
  display: flex;
  gap: var(--space-sm);
  margin-bottom: var(--space-sm);
}

.data-table__sort-select {
  flex: 1;
  min-width: 0;
}

.data-table__sort :deep(.base-select__trigger),
.data-table__sort :deep(.sort-dir) {
  height: var(--control-h);
}
</style>
