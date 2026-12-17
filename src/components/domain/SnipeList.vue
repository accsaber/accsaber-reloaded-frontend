<script setup lang="ts">
import SwapList from '@/components/common/SwapList.vue'
import SnipeComparisonRow from '@/components/domain/SnipeComparisonRow.vue'
import { ScoreDetailModal, useScoreDetail } from '@/composables/useScoreDetail'
import type { SnipeComparisonResponse } from '@/types/api/snipe'

defineProps<{
  comparisons: SnipeComparisonResponse[]
  loading?: boolean
  refreshing?: boolean
  placeholders?: number
}>()

const { scoreDetail, showScoreResponse } = useScoreDetail()
</script>

<template>
  <div>
    <SwapList class="snipe-list" :items="comparisons" :item-key="(c) => c.mapDifficulty.id" :loading="loading"
      :refreshing="refreshing" :placeholders="placeholders">
      <template #placeholder>
        <SnipeComparisonRow class="placeholder" aria-hidden="true" />
      </template>
      <template #default="{ item, swap }">
        <SnipeComparisonRow :comparison="item" v-bind="swap" @open-detail="showScoreResponse" />
      </template>
    </SwapList>

    <ScoreDetailModal v-if="scoreDetail" v-bind="scoreDetail" />
  </div>
</template>

<style scoped>
.snipe-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
</style>
