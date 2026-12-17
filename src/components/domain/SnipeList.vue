<script setup lang="ts">
import SwapList from '@/components/common/SwapList.vue'
import SnipeComparisonRow from '@/components/domain/SnipeComparisonRow.vue'
import { useCategoryStore } from '@/stores/categories'
import { useModifierStore } from '@/stores/modifiers'
import type { SnipeComparisonResponse } from '@/types/api/snipe'
import type { ScoreResponse } from '@/types/api/users'
import type { ScoreDisplay } from '@/types/display'
import { toScoreDisplay } from '@/utils/mappers'
import { defineAsyncComponent, ref } from 'vue'

defineProps<{
  comparisons: SnipeComparisonResponse[]
  loading?: boolean
  refreshing?: boolean
  placeholders?: number
}>()

const ScoreDetailModal = defineAsyncComponent(() => import('@/components/domain/ScoreDetailModal.vue'))

const categoryStore = useCategoryStore()
const modifierStore = useModifierStore()

const detailOpen = ref(false)
const detailScore = ref<ScoreDisplay | null>(null)
const detailUserId = ref('')

function openDetail(score: ScoreResponse) {
  detailScore.value = toScoreDisplay(
    score,
    modifierStore.resolveModifierCodes(score.modifierIds),
    categoryStore.getCategoryCode(score.categoryId),
  )
  detailUserId.value = score.userId
  detailOpen.value = true
}
</script>

<template>
  <div>
    <SwapList class="snipe-list" :items="comparisons" :item-key="(c) => c.mapDifficulty.id" :loading="loading"
      :refreshing="refreshing" :placeholders="placeholders">
      <template #placeholder>
        <SnipeComparisonRow class="placeholder" aria-hidden="true" />
      </template>
      <template #default="{ item, swap }">
        <SnipeComparisonRow :comparison="item" v-bind="swap" @open-detail="openDetail" />
      </template>
    </SwapList>

    <ScoreDetailModal v-if="detailScore" :open="detailOpen" :score="detailScore" :user-id="detailUserId"
      @close="detailOpen = false" />
  </div>
</template>

<style scoped>
.snipe-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
</style>
