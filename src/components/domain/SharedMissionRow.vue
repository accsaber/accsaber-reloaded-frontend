<script setup lang="ts">
import ProgressBar from '@/components/common/ProgressBar.vue'
import MissionRewards from '@/components/domain/MissionRewards.vue'
import type { MissionResponse } from '@/types/api/missions'
import { DAY_MS } from '@/utils/constants'
import { formatUnlockDate } from '@/utils/events'
import {
  formatMissionValue,
  missionProgressLabel,
  missionUnitLabel,
} from '@/utils/missions'
import { computed } from 'vue'
import { formatDuration } from '@/utils/formatters'

const props = defineProps<{
  mission: MissionResponse
  locked: boolean
  now: number
  memberRow?: MissionResponse | null
}>()

const emit = defineEmits<{
  contributors: []
}>()

const URGENT_MS = DAY_MS

const target = computed(() => props.mission.targetValue ?? 0)
const progress = computed(() => props.mission.progressValue ?? 0)
const contributors = computed(() => props.mission.contributors ?? 0)
const yours = computed(() => props.mission.yourContribution ?? 0)

const perMember = computed(() => props.mission.perMember === true)

const ratio = computed(() => (target.value > 0 ? progress.value / target.value : 0))

const yoursRatio = computed(() =>
  target.value > 0 && !perMember.value ? yours.value / target.value : 0,
)

const progressLabel = computed(() => {
  if (!perMember.value) return missionProgressLabel(props.mission.type, progress.value, target.value)
  const unit = target.value === 1 ? 'member' : 'members'
  return `${formatMissionValue(progress.value)} / ${formatMissionValue(target.value)} ${unit}`
})

const memberProgress = computed(() => {
  const row = props.memberRow
  if (!row || !perMember.value) return null
  if (row.targetValue === undefined) return row.status === 'completed' ? 'done' : 'not yet'
  return missionProgressLabel(row.type, row.progressValue ?? 0, row.targetValue)
})

const remainingMs = computed(() => {
  if (!props.mission.expiresAt) return null
  return new Date(props.mission.expiresAt).getTime() - props.now
})

const state = computed<'upcoming' | 'active' | 'completed' | 'expired'>(() => {
  if (props.mission.status == null) return 'upcoming'
  if (props.mission.status === 'completed') return 'completed'
  const closed = props.mission.endsWithWeek && (remainingMs.value ?? 1) <= 0
  return props.mission.status === 'active' && !closed ? 'active' : 'expired'
})

const unlockLabel = computed(() =>
  (props.locked || state.value === 'upcoming')
  && props.mission.unlocksAt
  && new Date(props.mission.unlocksAt).getTime() > props.now
    ? `Unlocks ${formatUnlockDate(props.mission.unlocksAt)}`
    : null,
)

const deadline = computed(() => {
  if (state.value !== 'active' || !props.mission.endsWithWeek || !props.mission.expiresAt) return null
  return formatDuration(new Date(props.mission.expiresAt).getTime() - props.now, { zero: 'expired' })
})

const urgent = computed(() =>
  deadline.value !== null && (remainingMs.value ?? Number.POSITIVE_INFINITY) <= URGENT_MS,
)

const contributorsLabel = computed(() =>
  contributors.value === 1 ? '1 contributor' : `${formatMissionValue(contributors.value)} contributors`,
)

const yourShare = computed(() =>
  yours.value > 0 && !perMember.value ? missionUnitLabel(props.mission.type, yours.value) : null,
)
</script>

<template>
  <article class="cm" :class="[`cm--${state}`, { 'cm--urgent': urgent, 'cm--locked': locked }]">
    <header class="cm__head">
      <svg v-if="locked" class="cm__lock" width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <h3 class="cm__name">{{ mission.name }}</h3>
      <MissionRewards
        :xp-reward="mission.xpReward"
        :clan-xp-reward="mission.clanXpReward"
        :standing-reward="mission.standingReward"
        :per-contributor="mission.pool === 'clan'"
        :item-reward="mission.itemReward"
        :size="32"
      />
    </header>

    <p v-if="mission.description" class="cm__desc">{{ mission.description }}</p>

    <div v-if="!locked && target > 0" class="cm__bar">
      <ProgressBar :value="ratio" :share="yoursRatio" />
      <span class="cm__count">{{ progressLabel }}</span>
    </div>

    <div class="cm__meta">
      <span v-if="unlockLabel" class="cm__empty">{{ unlockLabel }}</span>
      <button v-else-if="contributors > 0" type="button" class="cm__contributors" aria-haspopup="dialog"
        @click="emit('contributors')">
        {{ contributorsLabel }}
      </button>
      <span v-else class="cm__empty">No contributions yet.</span>

      <span v-if="memberProgress" class="cm__yours-label">Your goal: {{ memberProgress }}</span>
      <span v-else-if="yourShare" class="cm__yours-label">Your share {{ yourShare }}</span>

      <span v-if="state === 'completed'" class="cm__flag cm__flag--done">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Complete
      </span>
      <span v-else-if="state === 'expired'" class="cm__flag cm__flag--missed">Expired, no rewards</span>
      <span v-else-if="deadline" class="cm__flag cm__flag--deadline">Ends in {{ deadline }}</span>
    </div>
  </article>
</template>

<style scoped>
.cm {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md) 0;
}

.cm--expired {
  opacity: 0.6;
}

.cm--locked {
  opacity: 0.5;
}

.cm__lock {
  flex-shrink: 0;
  color: var(--text-tertiary);
}

.cm__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}

.cm__name {
  margin: 0;
  flex: 1 1 12rem;
  min-width: 0;
  font-size: var(--text-card-title);
  font-weight: 600;
  color: var(--text-primary);
}

.cm__desc {
  margin: 0;
  font-size: var(--text-body);
  line-height: 1.45;
  color: var(--text-secondary);
}

.cm__bar {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-top: 2px;
}

.cm__count {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
}

.cm__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm);
  font-size: var(--text-caption);
}

.cm__contributors {
  padding: 0;
  border: none;
  background: none;
  font-family: var(--font-sans);
  font-size: inherit;
  color: var(--text-secondary);
  cursor: pointer;
  border-bottom: 1px solid var(--bg-overlay);
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}

.cm__contributors:hover {
  color: var(--text-primary);
  border-bottom-color: var(--text-tertiary);
}

.cm__yours-label {
  color: var(--page-accent, var(--accent));
}

.cm__flag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  margin-left: auto;
  font-weight: 600;
  color: var(--text-tertiary);
}

.cm__flag--done {
  color: var(--success);
}

.cm__flag--missed {
  color: var(--error);
}

.cm__flag--deadline {
  color: var(--text-secondary);
}

.cm--urgent .cm__flag--deadline {
  color: var(--warning);
}

.cm__empty {
  color: var(--text-tertiary);
}
</style>
