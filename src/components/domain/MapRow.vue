<script setup lang="ts">
import CoverImage from '@/components/common/CoverImage.vue'
import DifficultyBadge from '@/components/domain/DifficultyBadge.vue'
import MapNameCell from '@/components/domain/MapNameCell.vue'
import { useCategoryStore } from '@/stores/categories'
import type { CoverSource } from '@/utils/media'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

interface MapRowSource extends CoverSource {
  songName: string
  songSubName?: string | null
  songAuthor?: string | null
  mapAuthor?: string | null
  difficulty?: string
  characteristic?: string | null
}

withDefaults(defineProps<{
  map: MapRowSource
  to?: RouteLocationRaw
  size?: number
  categoryCode?: string | null
}>(), {
  size: 40,
})

const categoryStore = useCategoryStore()
</script>

<template>
  <component :is="to ? RouterLink : 'span'" class="map-row" :class="{ 'map-row--link': to, 'map-row--dense': size <= 32 }"
    :to="to">
    <CoverImage :source="map" :alt="map.songName" :size="size" />
    <MapNameCell class="map-row__text" :name="map.songName" :sub-name="map.songSubName" :artist="map.songAuthor ?? ''"
      :mapper="map.mapAuthor ?? ''">
      <DifficultyBadge v-if="map.difficulty" :difficulty="map.difficulty" />
      <span v-if="map.characteristic && map.characteristic.toLowerCase() !== 'standard'" class="caption">
        {{ map.characteristic }}
      </span>
      <span v-if="categoryCode" class="map-row__category" :style="{ color: categoryStore.getAccent(categoryCode) }">
        {{ categoryStore.getShortName(categoryCode) }}
      </span>
      <slot />
    </MapNameCell>
  </component>
</template>

<style scoped>
.map-row {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-width: 0;
  font-size: var(--text-body);
  color: inherit;
  text-align: start;
  text-decoration: none;
}

.map-row__text {
  flex: 1;
}

.map-row__category {
  font-size: var(--text-caption);
  font-weight: 600;
  white-space: nowrap;
}

.map-row :deep(.caption) {
  white-space: nowrap;
}

.map-row :deep(.map-name__song) {
  transition: color var(--dur-fast) var(--ease-out);
}

.map-row--link:hover :deep(.map-name__song) {
  color: var(--page-accent, var(--accent));
}

.map-row--dense {
  gap: var(--space-sm);
  line-height: 1.15;
}

.map-row--dense :deep(.map-name__song) {
  line-height: 1.25;
}

.map-row--dense :deep(.difficulty-badge) {
  line-height: inherit;
}
</style>
