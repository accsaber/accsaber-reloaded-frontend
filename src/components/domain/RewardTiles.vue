<script setup lang="ts" generic="T extends MilestoneRewardResponse">
import RewardItemTile from '@/components/domain/RewardItemTile.vue'
import type { MilestoneRewardResponse } from '@/types/api/milestones'

withDefaults(defineProps<{ rewards: T[]; size?: number }>(), { size: 36 })

defineSlots<{ default?(props: { reward: T }): unknown }>()
</script>

<template>
  <ul class="reward-tiles">
    <li v-for="(reward, i) in rewards" :key="i" class="reward-tiles__item">
      <RewardItemTile :item="reward.item" :size="size" />
      <span v-if="reward.quantity > 1" class="reward-tiles__quantity">x{{ reward.quantity }}</span>
      <slot :reward="reward" />
    </li>
  </ul>
</template>

<style scoped>
.reward-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  margin: 0;
  padding: 0;
  list-style: none;
}

.reward-tiles__item {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.reward-tiles__quantity {
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-primary);
}
</style>
