<script setup lang="ts">
import PinnedScoreCard from '@/views/profile/PinnedScoreCard.vue'
import StoredFold from '@/components/common/StoredFold.vue'
import type { ScoreDetailPlayer } from '@/components/domain/ScoreDetailModal.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import { ScoreDetailModal, useScoreDetail } from '@/composables/useScoreDetail'
import type { PinnedScoreResponse } from '@/types/api/users'

defineProps<{
  pinned: PinnedScoreResponse[]
  loading: boolean
  isSelfProfile: boolean
  maxSlots: number
  player?: ScoreDetailPlayer | null
}>()

const emit = defineEmits<{
  unpin: [scoreId: string]
  'update-comment': [payload: { scoreId: string, comment: string | null }]
}>()

const { scoreDetail, showScoreResponse } = useScoreDetail()
</script>

<template>
  <StoredFold v-if="loading || pinned.length" label="Pinned" storage-key="pinned-scores"
    aria-label="Pinned scores">
    <template #meta>
      <span v-if="isSelfProfile && !loading" class="caption">{{ pinned.length }} of {{ maxSlots }}</span>
    </template>
    <SwapList class="pinned__grid" :items="pinned" :item-key="(pin) => pin.score.id" :loading="loading">
      <template #placeholder>
        <SkeletonLoader class="placeholder" variant="text" height="124px" />
      </template>
      <template #default="{ item: pin, swap }">
        <PinnedScoreCard v-bind="swap" :score="pin.score" :comment="pin.comment" :editable="isSelfProfile"
          @unpin="emit('unpin', $event)" @open-detail="showScoreResponse"
          @save-comment="emit('update-comment', $event)" />
      </template>
    </SwapList>

    <ScoreDetailModal v-if="scoreDetail" v-bind="scoreDetail" :player="player" />
  </StoredFold>
</template>

<style scoped>
.pinned__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--space-md);
}
</style>
