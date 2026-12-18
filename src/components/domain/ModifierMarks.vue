<script setup lang="ts">
import { useModifierColor } from '@/composables/useModifierColor'
import type { ItemModifierRef } from '@/types/api/items'
import { sortModifiersByKey, visibleModifiers } from '@/utils/items'
import { computed } from 'vue'

const props = defineProps<{
  modifiers: ItemModifierRef[]
}>()

const FALLBACK_GLYPH = 'M6 0 12 6 6 12 0 6Z'

const MODIFIER_GLYPHS: Record<string, string> = {
  genuine: 'M1 6.5 3 4.5 5 6.5 9.5 2 11.5 4 5 10.5Z',
  founders: 'M1 3 4 6 6 2 8 6 11 3 10 10H2Z',
  haunted: 'M6 1a4 4 0 0 1 4 4v6l-1.33-1.5L7.33 11 6 9.5 4.67 11 3.33 9.5 2 11V5a4 4 0 0 1 4-4ZM4.5 4.5v1.5h1V4.5ZM6.5 4.5v1.5h1V4.5Z',
  battle_worn: 'M4 1h2.5l-3 10H1ZM8.5 1H11L8 11H5.5Z',
  strange: 'M1 7h2.5v4H1ZM4.75 4h2.5v7h-2.5ZM8.5 1H11v10H8.5Z',
  decorated: 'M6 .8 7.35 4.44 11.23 4.6 8.19 7.01 9.23 10.75 6 8.6 2.77 10.75 3.81 7.01 .77 4.6 4.65 4.44Z',
  unusual: 'M6 0 7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z',
  vintage: 'M2 1h8v2L7.5 6 10 9v2H2V9l2.5-3L2 3Z',
  jolly: 'M5.25 0v12h1.5V0ZM10.82 9.65 11.57 8.35 1.18 2.35 .43 3.65ZM11.57 3.65 10.82 2.35 .43 8.35 1.18 9.65Z',
  collectors: 'M3 1h6l3 3.5L6 11 0 4.5Z',
  holographic: 'M6 .5 11.5 10.5H.5ZM6 4.2 3.4 9H8.6Z',
  ascendant: 'M6 1 11 6H8L6 4 4 6H1ZM6 6 11 11H8L6 9 4 11H1Z',
}

const marks = computed(() => sortModifiersByKey(visibleModifiers(props.modifiers)))
const { resolve } = useModifierColor(marks)
</script>

<template>
  <span v-if="marks.length > 0" class="modifier-marks" aria-hidden="true">
    <svg
      v-for="modifier in marks"
      :key="modifier.key"
      class="modifier-marks__mark"
      viewBox="0 0 12 12"
      :style="{ color: resolve(modifier) ?? undefined }"
    >
      <path :d="MODIFIER_GLYPHS[modifier.key] ?? FALLBACK_GLYPH" fill="currentColor" />
    </svg>
  </span>
</template>

<style scoped>
.modifier-marks {
  position: absolute;
  bottom: var(--space-xs);
  left: var(--space-xs);
  z-index: 2;
  display: flex;
  flex-direction: column-reverse;
  gap: 2px;
  pointer-events: none;
}

.modifier-marks__mark {
  width: 14px;
  height: 14px;
  color: var(--text-secondary);
  stroke: var(--bg-base);
  stroke-width: 1;
  paint-order: stroke;
  overflow: visible;
}
</style>
