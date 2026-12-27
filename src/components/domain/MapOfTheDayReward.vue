<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import StatusMark from '@/components/common/StatusMark.vue'
import MissionRewards from '@/components/domain/MissionRewards.vue'
import { useNow } from '@/composables/useNow'
import type { MapOfTheDayResponse } from '@/types/api/missions'
import { formatDuration } from '@/utils/formatters'
import { computed } from 'vue'

const props = defineProps<{
  entry: MapOfTheDayResponse
  compact?: boolean
}>()

const now = useNow(30_000)

const reward = computed(() => {
  const { xp, maxXp, baseXp, xpPerPlayer, players, finished } = props.entry
  return finished ? xp : Math.min(maxXp, baseXp + xpPerPlayer * (players + 1))
})
const completions = computed(() => `${props.entry.players} ${props.entry.players === 1 ? 'completion' : 'completions'}`)
const timeLeft = computed(() => formatDuration(Date.parse(props.entry.endsAt) - now.value))
const summary = computed(() =>
  `${props.entry.finished ? 'You finished it, ' : ''}${completions.value}, ends in ${timeLeft.value}`,
)

const sum = computed(() => {
  const { baseXp, xpPerPlayer, players, finished } = props.entry
  return [
    { label: 'Base', xp: baseXp },
    { label: `${completions.value} × ${xpPerPlayer}`, xp: players * xpPerPlayer },
    ...(finished ? [] : [{ label: 'Yours', xp: xpPerPlayer }]),
  ]
})
</script>

<template>
  <span class="motd-reward">
    <StatusMark v-if="entry.finished" done />
    <MissionRewards v-if="compact" :xp-reward="reward" />
    <span v-else>Reward: <strong>{{ reward }} XP</strong></span>
    <HintTooltip :text="summary" side="below" align="end">
      <span class="motd-reward__sum">
        <template v-for="row in sum" :key="row.label">
          <span>{{ row.label }}</span>
          <span>{{ row.xp }} XP</span>
        </template>
        <strong>{{ reward === entry.maxXp ? 'Max reward' : 'Reward' }}</strong>
        <strong>{{ reward }} XP</strong>
        <span>Ends in</span>
        <span>{{ timeLeft }}</span>
      </span>
    </HintTooltip>
  </span>
</template>

<style scoped>
.motd-reward {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.motd-reward strong {
  font-weight: 600;
  color: var(--text-primary);
}

.motd-reward__sum {
  display: grid;
  grid-template-columns: auto auto;
  gap: var(--space-xs) var(--space-lg);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.motd-reward__sum > :nth-child(even) {
  text-align: end;
}
</style>
