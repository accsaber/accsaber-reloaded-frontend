<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import type { PlayNote } from '@/types/api/plays'
import { formatAccuracy, formatCount, formatFixed, formatSigned } from '@/utils/formatters'
import { computed } from 'vue'
import BlockCut from './BlockCut.vue'
import { accuracyOf, averageCut, averageOf, COLUMNS, HAND_COLORS, HANDS, isAt, leanOf, pointsGained, pointsText, ROWS, swingLines, swingMissing, type GridPosition, type NotePair } from './cuts'

const props = defineProps<{
  hand: number
  notes: PlayNote[]
  pairs: NotePair[] | null
  picked: GridPosition | null
}>()

const emit = defineEmits<{
  pick: [position: GridPosition]
  preview: [position: GridPosition | null]
}>()

function gainOf(pairs: NotePair[]): number | null {
  return pairs.length ? pairs.reduce((sum, pair) => sum + pointsGained(pair), 0) / pairs.length : null
}

function valueOf(notes: PlayNote[], pairs: NotePair[] | null, decimals: number) {
  if (!pairs) return { text: formatFixed(averageOf(notes), decimals) }
  const gain = gainOf(pairs)
  const rounded = gain == null ? 0 : Number(gain.toFixed(decimals))
  return { text: formatSigned(gain == null ? null : rounded, decimals), better: rounded > 0, worse: rounded < 0 }
}

const handNotes = computed(() => props.notes.filter((note) => note.hand === props.hand))
const handPairs = computed(() => props.pairs?.filter(({ note }) => note.hand === props.hand) ?? null)
const total = computed(() => valueOf(handNotes.value, handPairs.value, 2))
const accuracy = computed(() => {
  const pairs = handPairs.value
  if (!pairs) return formatAccuracy(accuracyOf(handNotes.value))
  if (!pairs.length) return formatSigned(null, 2)
  return `${formatSigned((accuracyOf(pairs.map(({ note }) => note))! - accuracyOf(pairs.map(({ other }) => other))!) * 100, 2)}%`
})

const cells = computed(() => ROWS.flatMap(({ y, name }) => COLUMNS.map((x) => {
  const position = { hand: props.hand, x, y }
  const notes = handNotes.value.filter((note) => isAt(note, position))
  const pairs = handPairs.value?.filter(({ note }) => isAt(note, position)) ?? null
  return {
    position,
    label: `${name} row, column ${x + 1}`,
    count: pairs?.length ?? notes.length,
    picked: !!props.picked && isAt(props.picked, position),
    ...valueOf(notes, pairs, 1),
  }
})))

const shownNotes = computed(() => {
  const { picked, hand } = props
  return picked?.hand === hand ? handNotes.value.filter((note) => isAt(note, picked)) : handNotes.value
})
const missing = computed(() => swingMissing(shownNotes.value))
const shown = computed(() => {
  const { lean, sideways } = leanOf(shownNotes.value)
  return { cut: averageCut(shownNotes.value, lean == null ? null : sideways ? lean : -lean), sideways }
})
</script>

<template>
  <section class="hand surface-card" :style="{ '--hand': HAND_COLORS[hand] }">
    <header class="hand__header">
      <h2 class="card-title hand__title">{{ HANDS[hand] }}</h2>
      <BaseButton v-if="picked?.hand === hand" size="sm" @click="emit('pick', picked)">Show All</BaseButton>
      <span class="hand__value" :class="{ 'hand__value--better': total.better, 'hand__value--worse': total.worse }">{{ accuracy }}</span>
      <span class="hand__value" :class="{ 'hand__value--better': total.better, 'hand__value--worse': total.worse }">{{ total.text }}</span>
    </header>
    <div class="hand__grid" @mouseleave="emit('preview', null)">
      <template v-for="cell in cells" :key="cell.label">
        <button v-if="cell.count || cell.picked" type="button" class="hand__cell hand__cell--played" :aria-pressed="cell.picked"
          :aria-label="`${cell.label}: ${cell.text}, ${cell.count} notes`" @click="emit('pick', cell.position)"
          @mouseenter="emit('preview', cell.position)"
          @focus="emit('preview', cell.position)" @blur="emit('preview', null)">
          <span class="hand__value" :class="{ 'hand__value--better': cell.better, 'hand__value--worse': cell.worse }">{{ cell.text }}</span>
          <span class="caption">{{ formatCount(cell.count) }} {{ cell.count === 1 ? 'note' : 'notes' }}</span>
        </button>
        <span v-else class="hand__cell" />
      </template>
    </div>
    <div class="hand__cut">
      <BlockCut v-if="!missing" class="hand__block" :class="{ 'hand__block--sideways': shown.sideways }" :hand="hand" :cut="shown.cut" />
      <div class="hand__lines">
        <p class="hand__points">
          {{ pointsText(shownNotes) }}
          <HintTooltip label="Points" text="Before, center and after, out of 70, 15 and 30" />
        </p>
        <p v-for="(line, i) in swingLines(shownNotes)" :key="i" class="caption">{{ line }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hand {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.hand__header {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  height: var(--control-h);
}

.hand__title {
  color: var(--hand);
}

.hand__header > :nth-last-child(2) {
  margin-left: auto;
}

.hand__value {
  font-family: var(--font-mono);
  font-weight: 500;
  color: var(--text-primary);
}

.hand__value--better {
  color: var(--success);
}

.hand__value--worse {
  color: var(--error);
}

.hand__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-xs);
}

.hand__cell {
  display: grid;
  place-content: center;
  height: 64px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-btn);
  background: var(--bg-base);
  font-size: var(--text-body);
  text-align: center;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.hand__cell--played {
  background: var(--bg-elevated);
  cursor: pointer;
}

.hand__cell--played:hover,
.hand__cell--played[aria-pressed='true'] {
  background: color-mix(in srgb, var(--hand) 35%, var(--bg-base));
}

.hand__cell--played:is(:hover, [aria-pressed='true']) > span {
  color: var(--text-primary);
}

.hand__cell--played:focus-visible {
  outline: 2px solid var(--accent);
}

.hand__cut {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  height: 80px;
}

.hand__block {
  flex: none;
  width: 80px;
  height: 80px;
  margin-inline: -10px;
}

.hand__block--sideways {
  rotate: 90deg;
}

.hand__points {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin: 0;
  font-family: var(--font-mono);
  font-weight: 500;
  color: var(--text-primary);
}
</style>
