<script setup lang="ts">
import MapRow from '@/components/domain/MapRow.vue'
import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import { pickCoverUrl } from '@/utils/media'
import { observeSize } from '@/utils/observe'
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  total: number
  sample: PublicMapDifficultyResponse[]
  picked: PublicMapDifficultyResponse | null
}>()

const TILE = 34
const TILE_GAP = 4
const ROWS = 2

const gridRef = ref<HTMLElement | null>(null)
const slots = ref(0)
let stopObserving: (() => void) | undefined

onMounted(() => {
  const grid = gridRef.value
  if (!grid) return
  const measure = () => {
    slots.value = ROWS * Math.floor((grid.clientWidth + TILE_GAP) / (TILE + TILE_GAP))
  }
  measure()
  stopObserving = observeSize(grid, measure)
})
onUnmounted(() => stopObserving?.())

const tiles = computed(() => {
  const picked = props.picked
  const rest = props.sample.filter((d) => d.id !== picked?.id)
  const all = picked ? [picked, ...rest] : rest
  return all.slice(0, Math.max(0, props.total > slots.value ? slots.value - 1 : slots.value)).map((difficulty) => ({
    difficulty,
    cover: pickCoverUrl(difficulty),
    chosen: difficulty.id === picked?.id,
  }))
})

const overflow = computed(() => Math.max(0, props.total - tiles.value.length))
</script>

<template>
  <div class="pool">
    <div ref="gridRef" class="pool__grid">
      <span
        v-for="tile in tiles"
        :key="tile.difficulty.id"
        class="pool__tile"
        :class="{ 'pool__tile--chosen': tile.chosen }"
        :title="`${tile.difficulty.songName} · ${tile.difficulty.difficulty} · complexity ${(tile.difficulty.complexity ?? 0).toFixed(2)}`"
      >
        <img
          v-if="tile.cover"
          class="pool__cover"
          :src="tile.cover"
          alt=""
          loading="lazy"
          decoding="async"
        />
      </span>
      <span v-if="overflow > 0" class="pool__overflow">+{{ overflow }}</span>
    </div>

    <div v-if="picked" class="pool__picked">
      <MapRow class="pool__picked-map" :map="picked" />
      <span class="caption pool__picked-stats">
        complexity {{ (picked.complexity ?? 0).toFixed(2) }}
        <template v-if="picked.statistics?.maxAp">
          · best on record {{ Math.round(picked.statistics.maxAp).toLocaleString() }} AP
        </template>
      </span>
    </div>
  </div>
</template>

<style scoped>
.pool {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.pool__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, 34px);
  gap: var(--space-xs);
}

.pool__tile {
  height: 34px;
  border-radius: var(--radius-btn);
  background: var(--bg-elevated);
  overflow: hidden;
  opacity: 0.4;
  transition: opacity var(--dur-fast) var(--ease-out);
}

.pool__tile--chosen {
  opacity: 1;
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.pool__cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pool__overflow {
  align-self: center;
  text-align: center;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
}

.pool__picked {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs) var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-card);
  background: var(--bg-base);
}

.pool__picked-map {
  flex: 1 1 240px;
}

.pool__picked-stats {
  font-family: var(--font-mono);
}
</style>
