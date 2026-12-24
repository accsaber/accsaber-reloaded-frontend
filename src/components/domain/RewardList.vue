<script setup lang="ts">
import RewardItemTile from '@/components/domain/RewardItemTile.vue'
import type { MilestoneRewardResponse } from '@/types/api/milestones'

withDefaults(
  defineProps<{
    rewards: MilestoneRewardResponse[]
    label?: string
    ceremonial?: boolean
  }>(),
  { label: 'Reward', ceremonial: false },
)
</script>

<template>
  <section v-if="rewards.length" class="reward-list">
    <h3 class="field-label">{{ rewards.length > 1 ? `${label}s` : label }}</h3>
    <ul class="reward-list__list">
      <li v-for="reward in rewards" :key="reward.item.id" class="reward-list__item">
        <RewardItemTile :item="reward.item" :size="ceremonial ? 64 : 44" />
        <span class="reward-list__text">
          <span class="reward-list__name">{{ reward.item.name }}</span>
          <span class="caption reward-list__meta">
            {{ reward.item.rarity }}<template v-if="reward.quantity > 1"> · x{{ reward.quantity }}</template>
          </span>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.reward-list,
.reward-list__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.reward-list__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.reward-list__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm) var(--space-md);
}

.reward-list__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.reward-list__name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-primary);
}

.reward-list__meta {
  text-transform: capitalize;
}
</style>
