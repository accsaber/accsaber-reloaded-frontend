<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import MapOfTheDayReward from '@/components/domain/MapOfTheDayReward.vue'
import MapRow from '@/components/domain/MapRow.vue'
import { useCategoryStore } from '@/stores/categories'
import type { MapOfTheDayResponse } from '@/types/api/missions'
import { buildDifficultyRoute } from '@/utils/mapRoute'

defineProps<{
  entry: MapOfTheDayResponse | null
  loading: boolean
  compact?: boolean
}>()

const categoryStore = useCategoryStore()
</script>

<template>
  <SwapList :items="entry ? [entry] : []" :item-key="(item) => item.day" :loading="loading && !entry" :placeholders="1">
    <template #placeholder>
      <div class="placeholder motd-row">
        <div class="motd-row__ghost">
          <SkeletonLoader width="40px" height="40px" />
          <div class="motd-row__lines">
            <SkeletonLoader width="min(120px, 100%)" height="14px" />
            <SkeletonLoader width="min(200px, 100%)" height="12px" />
          </div>
        </div>
        <SkeletonLoader class="motd-row__amount" :class="{ 'motd-row__amount--compact': compact }"
          width="var(--amount-width)" height="16px" />
      </div>
    </template>
    <template #default="{ item, swap }">
      <div v-bind="swap" class="motd-row">
        <MapRow :map="item.map" :to="buildDifficultyRoute(item.map)"
          :category-code="categoryStore.getCategoryCode(item.map.categoryId)" />
        <MapOfTheDayReward :entry="item" :compact="compact" />
      </div>
    </template>
  </SwapList>
</template>

<style scoped>
.motd-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-md);
}

.motd-row__ghost {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.motd-row__amount {
  --amount-width: 212px;
}

.motd-row__lines {
  display: grid;
  flex: 1;
  gap: var(--space-xs);
}

@media (max-width: 767px) {
  .motd-row__amount {
    --amount-width: 132px;
  }
}

.motd-row__amount--compact {
  --amount-width: 80px;
}
</style>
