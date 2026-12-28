<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import StatusMark from '@/components/common/StatusMark.vue'
import TimeLeft from '@/components/common/TimeLeft.vue'
import BreakdownLines, { type BreakdownLine } from '@/components/domain/BreakdownLines.vue'
import { useNow } from '@/composables/useNow'
import type { MapOfTheDayResponse } from '@/types/api/missions'
import { formatCount, formatDuration } from '@/utils/formatters'
import { computed } from 'vue'

const props = defineProps<{
  entry: MapOfTheDayResponse
  compact?: boolean
}>()

const now = useNow(30_000)

const formatXp = (xp: number) => `${formatCount(xp)} XP`

const reward = computed(() => {
  const { baseXp, xpPerPlayer, players, maxXp, finished } = props.entry
  return Math.min(maxXp, baseXp + xpPerPlayer * (finished ? players : players + 1))
})
const atMax = computed(() => reward.value === props.entry.maxXp)
const amount = computed(() => (atMax.value ? formatXp(reward.value) : `${formatCount(reward.value)}+ XP`))
const timeLeft = computed(() => formatDuration(Date.parse(props.entry.endsAt) - now.value))
const note = computed(() =>
  `${props.entry.finished ? "You'll" : "Pass the map and you'll"} get the final amount in ${timeLeft.value}.`,
)

const lines = computed<BreakdownLine[]>(() => {
  const { baseXp, xpPerPlayer, players, finished } = props.entry
  return [
    { label: 'Base', value: formatXp(baseXp) },
    {
      label: `${formatCount(players)} ${players === 1 ? 'completion' : 'completions'} × ${xpPerPlayer}`,
      value: formatXp(players * xpPerPlayer),
      muted: !players,
    },
    ...(finished ? [] : [{ label: 'Yours', value: formatXp(xpPerPlayer) }]),
    { label: atMax.value ? 'Total (max)' : 'Total', value: formatXp(reward.value), total: true },
  ]
})
</script>

<template>
  <span class="motd-reward" :class="{ 'motd-reward--compact': compact }">
    <StatusMark v-if="entry.finished" done />
    <span>
      <template v-if="!compact">Reward: </template>
      <strong>{{ amount }}</strong>
    </span>
    <TimeLeft v-if="!compact" class="motd-reward__when" :text="timeLeft" />
    <HintTooltip :text="note" side="below" align="end">
      <BreakdownLines class="motd-reward__lines" :lines="lines" />
      <p class="motd-reward__note">{{ note }}</p>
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
  color: var(--accent-overall);
}

.motd-reward--compact {
  font-family: var(--font-mono);
  font-size: var(--text-caption);
}

.motd-reward__lines {
  --breakdown-total: var(--accent-overall);
}

.motd-reward__note {
  margin: var(--space-sm) 0 0;
  color: var(--text-secondary);
}

@media (max-width: 767px) {
  .motd-reward .motd-reward__when {
    display: none;
  }
}
</style>
