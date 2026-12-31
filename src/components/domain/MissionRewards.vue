<script setup lang="ts">
import RewardItemTile from '@/components/domain/RewardItemTile.vue'
import type { ItemResponse } from '@/types/api/items'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    xpReward?: number | null
    clanXpReward?: number | null
    standingReward?: number | null
    perContributor?: boolean
    itemReward?: ItemResponse | null
    size?: number
  }>(),
  { xpReward: null, clanXpReward: null, standingReward: null, itemReward: null, size: 32 },
)

function plus(value: number | null, unit: string): string | null {
  return value != null && value > 0 ? `+${Math.round(value).toLocaleString()} ${unit}` : null
}

const xp = computed(() =>
  [
    plus(props.clanXpReward, 'clan XP'),
    plus(props.standingReward, 'Standing'),
    plus(props.xpReward, props.perContributor ? 'XP for each contributor' : 'XP'),
  ].filter(Boolean).join(' · '),
)
</script>

<template>
  <div v-if="xp || itemReward" class="mission-rewards">
    <div v-if="xp" class="mission-rewards__xp replace">
      <Transition name="replace">
        <div :key="xp">{{ xp }}</div>
      </Transition>
    </div>
    <RewardItemTile v-if="itemReward" :item="itemReward" :size="size" />
  </div>
</template>

<style scoped>
.mission-rewards {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-shrink: 0;
}

.mission-rewards__xp {
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--page-accent, var(--accent));
  white-space: nowrap;
}
</style>
