<script setup lang="ts">
import EmptyState from '@/components/common/EmptyState.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import SharedMissionRow from '@/components/domain/SharedMissionRow.vue'
import type { MissionResponse } from '@/types/api/missions'
import { memberRowsByParent } from '@/utils/missions'
import { computed } from 'vue'

const props = defineProps<{
  missions: MissionResponse[] | null
  ownRows: MissionResponse[]
  now: number
}>()

const emit = defineEmits<{
  contributors: []
}>()

const memberRows = computed(() => memberRowsByParent(props.ownRows))
</script>

<template>
  <EmptyState v-if="missions?.length === 0" message="New missions arrive with the weekly reset" />
  <SwapList v-else class="clan-mission-stack" :items="missions ?? []" :item-key="(mission) => mission.id"
    :loading="!missions">
    <template #placeholder>
      <SkeletonLoader class="placeholder" height="127px" />
    </template>
    <template #default="{ item: mission, swap }">
      <SharedMissionRow v-bind="swap" :mission="mission" :locked="false" :now="now"
        :member-row="memberRows.get(mission.id)" @contributors="emit('contributors')" />
    </template>
  </SwapList>
</template>

<style scoped>
.clan-mission-stack {
  display: flex;
  flex-direction: column;
  padding: 0 var(--space-md);
}
</style>
