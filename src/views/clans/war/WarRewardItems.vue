<script setup lang="ts">
import RewardTiles from '@/components/domain/RewardTiles.vue'
import type { ClanWarRewardItemResponse } from '@/types/api/clans'
import { warRewardReach } from '@/utils/clans'

defineProps<{
  items: ClanWarRewardItemResponse[]
  reach?: boolean
}>()
</script>

<template>
  <RewardTiles :rewards="items" :size="reach ? 56 : 36">
    <template #default="{ reward }">
      <span v-if="reach" class="reward-items__reach">{{ warRewardReach(reward.topContributors) }}</span>
    </template>
  </RewardTiles>
</template>

<style scoped>
.reward-items__reach {
  max-width: 14ch;
  font-size: var(--text-caption);
  color: var(--text-secondary);
}
</style>
