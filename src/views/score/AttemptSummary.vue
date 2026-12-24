<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import { useModifierStore } from '@/stores/modifiers'
import type { PlayDetailResponse } from '@/types/api/plays'
import { attemptAccuracy, attemptEnd, attemptLabel, attemptMistakes, xpSplit, type Attempt } from '@/utils/attempts'
import { formatAccuracy, formatCount, formatFixed, formatSigned } from '@/utils/formatters'
import { getRankClass } from '@/utils/ranking'
import type { ResolvedReplay } from '@/utils/replay'
import { computed } from 'vue'

const props = defineProps<{
  attempt?: Attempt
  best?: Attempt
  ap: number | null
  play: PlayDetailResponse | null
  replays: ResolvedReplay[]
  embedded?: ResolvedReplay
  unwatchable: string
  watching: boolean
  downloading: boolean
  downloadError: string | null
}>()

const emit = defineEmits<{
  watch: []
  download: []
}>()

const modifierStore = useModifierStore()

const accuracy = computed(() => props.attempt && attemptAccuracy(props.attempt))
const finished = computed(() => !props.attempt || attemptEnd(props.attempt) === 'completed')
const hands = computed(() => props.play?.timeline?.points[props.play.timeline.points.length - 1])

const weighted = computed(() => {
  const score = props.attempt?.score
  return score?.active && score.weightedAp !== score.ap ? score.weightedAp : null
})
const gap = computed(() => {
  const best = props.best && attemptAccuracy(props.best)
  return accuracy.value == null || best == null ? null : (accuracy.value - best) * 100
})
const mistakes = computed(() => props.attempt && attemptMistakes(props.attempt))

const setup = computed(() => {
  const { score, play } = props.attempt ?? {}
  const codes = score ? modifierStore.resolveModifierCodes(score.modifierIds) : play?.modifiers.map((modifier) => modifier.code) ?? []
  return [...(score?.hmd ? [score.hmd] : []), ...codes].join(', ')
})

const rank = computed(() => {
  const score = props.attempt?.score
  return score?.active ? score.rank : score?.rankWhenSet
})

const context = computed(() => {
  const score = props.attempt?.score
  return [
    ...(finished.value ? [] : ['AP when stopped']),
    ...(weighted.value == null ? [] : [`${formatFixed(weighted.value, 2)} weighted`]),
    ...(gap.value == null || props.attempt === props.best ? [] : [`${formatSigned(gap.value, 2)}% vs PB`]),
    ...(score?.rankWhenSet && !score.active ? ['Rank at the time'] : []),
    ...(score?.rankWhenSet && score.active && score.rankWhenSet !== score.rank ? [`#${formatCount(score.rankWhenSet)} when set`] : []),
  ]
})

const facts = computed(() => {
  const { score, play } = props.attempt ?? {}
  const counts = score ?? play
  const flawed = !finished.value || !!mistakes.value
  return [
    { label: 'Combo', value: flawed && counts?.maxCombo ? formatCount(counts.maxCombo) : null },
    { label: '115 Streak', value: counts && formatCount(counts.streak115) },
    { label: 'Score', value: counts && formatCount(score?.score ?? play?.scoreNoMods) },
    { label: 'Without Mods', value: score && score.scoreNoMods !== score.score ? formatCount(score.scoreNoMods) : null },
    { label: 'Pauses', value: counts?.pauses ? formatCount(counts.pauses) : null },
    { label: 'XP', value: score?.xpGained ? formatFixed(score.xpGained, 1) : null, hint: score && xpSplit([score]) },
  ].filter((fact) => fact.value)
})
</script>

<template>
  <section class="summary surface-card" :aria-label="attempt && attemptLabel(attempt)">
    <div class="summary__result">
      <div class="summary__figures">
        <span v-if="rank" :class="getRankClass(rank)">#{{ formatCount(rank) }}</span>
        <span>{{ formatAccuracy(accuracy) }}</span>
        <span class="summary__ap">{{ formatFixed(ap, 2) }} AP</span>
      </div>

      <p class="summary__line">
        <span v-if="hands?.left != null" class="summary__left">Left {{ formatAccuracy(hands.left) }}</span>
        <span v-if="hands?.right != null" class="summary__right">Right {{ formatAccuracy(hands.right) }}</span>
        <span v-for="text in context" :key="text">{{ text }}</span>
      </p>

      <p class="summary__line">
        <span v-if="mistakes" class="summary__mistakes">{{ mistakes }}</span>
        <span v-else-if="attempt && finished" class="summary__combo">Full Combo</span>
        <span v-for="fact in facts" :key="fact.label" class="summary__fact">
          {{ fact.label }} <span class="summary__value">{{ fact.value }}</span>
          <HintTooltip v-if="fact.hint" :label="fact.label" :text="fact.hint" />
        </span>
        <span v-if="setup">{{ setup }}</span>
      </p>
    </div>

    <div class="summary__replays">
      <div class="summary__embed">
        <BaseButton class="summary__watch" variant="primary" :disabled="!embedded" @click="emit('watch')">
          <img v-if="embedded" :src="embedded.icon" alt="" width="20" height="20" decoding="async" />
          {{ watching && embedded ? 'Close Replay' : 'Watch Replay' }}
        </BaseButton>
        <HintTooltip :text="unwatchable" align="end" />
      </div>
      <Transition name="collapse">
        <div v-if="replays.length || attempt?.play?.hasReplay" class="collapsible">
          <div>
            <div class="or-divider">Or</div>
            <div class="summary__links">
              <BaseButton v-for="replay in replays" :key="replay.provider" size="sm" :href="replay.url">
                <img :src="replay.icon" alt="" width="16" height="16" loading="lazy" decoding="async" />
                {{ replay.name }}
              </BaseButton>
              <BaseButton v-if="attempt?.play?.hasReplay" size="sm" :loading="downloading" @click="emit('download')">Download .racc</BaseButton>
            </div>
          </div>
        </div>
      </Transition>
      <span v-if="downloadError" class="error-text">{{ downloadError }}</span>
    </div>
  </section>
</template>

<style scoped>
.summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md) var(--space-xl);
  min-width: 0;
}

.summary__result {
  container-type: inline-size;
  display: grid;
  flex: 1 1 440px;
  align-content: space-between;
  gap: var(--space-xs);
  min-width: 0;
  min-height: 136px;
}

.summary__figures {
  display: flex;
  gap: var(--space-xl);
  font-family: var(--font-mono);
  font-size: min(2.75rem, 7.5cqi);
  font-weight: 500;
  line-height: 1.2;
  color: var(--text-primary);
  white-space: nowrap;
}

.summary__ap {
  color: var(--accent);
}

.summary__line {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-md);
  min-height: 1lh;
  font-family: var(--font-mono);
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.summary__fact {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
}

.summary__value {
  font-weight: 500;
  color: var(--text-primary);
}

.summary__combo {
  color: var(--success);
}

.summary__mistakes {
  color: var(--error);
}

.summary__left {
  color: var(--hand-left);
}

.summary__right {
  color: var(--hand-right);
}

.summary__replays {
  flex: 0 1 344px;
  align-self: center;
}

.summary__embed {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.summary__watch {
  flex: 1;
}

.summary__links {
  display: flex;
  flex-wrap: wrap;
  align-content: start;
  gap: var(--space-sm);
}

.summary__links > * {
  flex: 1 1 auto;
}

.summary__links > :first-child:nth-last-child(4),
.summary__links > :first-child:nth-last-child(4) ~ * {
  flex-basis: 40%;
}

@media (max-width: 767px) {
  .summary {
    padding-inline: var(--space-md);
  }

  .summary__result {
    min-height: 128px;
  }

  .summary__figures {
    justify-content: space-between;
    gap: var(--space-sm);
  }

  .summary__line {
    column-gap: var(--space-sm);
  }

  .summary__replays {
    flex-basis: 100%;
  }

  .summary__links {
    min-height: calc(var(--control-h) + var(--space-lg));
  }
}
</style>
