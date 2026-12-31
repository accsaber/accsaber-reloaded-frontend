<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import MissionRewards from '@/components/domain/MissionRewards.vue'
import RerollButton from '@/components/domain/RerollButton.vue'
import type { RerollStep } from '@/composables/useMissionRerolls'
import { useSmoothHeight } from '@/composables/useSmoothHeight'
import { useCategoryStore } from '@/stores/categories'
import type { MissionResponse } from '@/types/api/missions'
import { buildDifficultyRoute } from '@/utils/mapRoute'
import { BAND_LABEL, formatMissionValue, missionProgressLabel, missionText } from '@/utils/missions'
import { computed, ref, useTemplateRef, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; to: RouteLocationRaw }
  | { kind: 'hint'; text: string; tip: string }

const props = defineProps<{
  mission: MissionResponse
  rerollStep?: RerollStep
  rerollError?: string
}>()

const emit = defineEmits<{
  navigate: []
  toggleAsk: []
  reroll: []
}>()

const categoryStore = useCategoryStore()

const isCompleted = computed(() => props.mission.status === 'completed')

const categoryInfo = computed(() =>
  props.mission.categoryCode ? categoryStore.getCategoryInfo(props.mission.categoryCode) : undefined,
)

const categoryName = computed(() => categoryInfo.value?.name ?? props.mission.categoryCode ?? '')
const categoryColor = computed(() => categoryInfo.value?.accent ?? 'var(--accent)')

const progress = computed(() => props.mission.progressValue ?? 0)

const target = computed(() => props.mission.targetValue ?? 0)

const hasBar = computed(() => target.value > 0)

const counterLabel = computed(() =>
  missionProgressLabel(props.mission.type, progress.value, target.value),
)

const rerollQuestion = computed(() =>
  hasBar.value && progress.value > 0
    ? `You'll lose your progress (${formatMissionValue(progress.value)}\u00a0/\u00a0${formatMissionValue(target.value)})`
    : 'Are you sure?',
)

const row = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
const rerollButton = useTemplateRef('rerollButton')
const keepButton = useTemplateRef('keepButton')
const swapped = ref(false)

useSmoothHeight(row, content)

watch(() => props.mission.id, () => { swapped.value = true })

watch(() => props.rerollStep, (step, previous) => {
  if (step === 'asking') keepButton.value?.$el.focus()
  else if (previous === 'asking' && row.value?.contains(document.activeElement)) rerollButton.value?.$el.focus()
}, { flush: 'post' })

function hiddenNumber({ type, targetAcc, noteTarget }: MissionResponse) {
  const average = noteTarget?.average?.toFixed(2)
  switch (type) {
    case 'TRAILING_PB_ON_MAP':
      return targetAcc != null ? { word: 'halftime', tip: `under ${targetAcc.toFixed(2)}%` } : null
    case 'HALF_PB_ON_MAP':
      return average ? { word: 'your PB', tip: `${average} average` } : null
    case 'NOTE_GROUP_ACC_ON_MAP':
      return average && noteTarget?.pbAverage != null
        ? { word: average, tip: `your PB has ${noteTarget.pbAverage.toFixed(2)}` }
        : null
    default:
      return null
  }
}

function inlineHint(segments: Segment[]): Segment[] {
  const m = props.mission
  const hidden = hiddenNumber(m)
  if (hidden) return inline(segments, hidden.word, (text) => ({ kind: 'hint', text, tip: hidden.tip }))
  const acc = m.targetAcc != null ? `${m.targetAcc.toFixed(2)}%` : null
  const ap = m.targetAp != null ? m.targetAp.toLocaleString() : null
  const score = m.targetScore != null ? m.targetScore.toLocaleString() : null
  const forms = [acc && `${acc} accuracy`, ap && `${ap} AP`, score && `${score} score`].filter(Boolean)
  if (forms.length < 2) return segments
  const anchor = [acc, ap, score, 'score'].find((word) =>
    word && segments.some((seg) => seg.kind === 'text' && seg.text.includes(word)),
  )
  return anchor ? inline(segments, anchor, (text) => ({ kind: 'hint', text, tip: forms.join(', ') })) : segments
}

function inlineLink(
  segments: Segment[],
  name: string | null | undefined,
  to: RouteLocationRaw | null,
): Segment[] {
  if (!name || !to) return segments
  return inline(segments, name, (text) => ({ kind: 'link', text, to }))
}

function inline(segments: Segment[], name: string, build: (text: string) => Segment): Segment[] {
  const out: Segment[] = []
  let replaced = false
  for (const seg of segments) {
    if (replaced || seg.kind !== 'text') {
      out.push(seg)
      continue
    }
    const idx = seg.text.indexOf(name)
    if (idx === -1) {
      out.push(seg)
      continue
    }
    if (idx > 0) out.push({ kind: 'text', text: seg.text.slice(0, idx) })
    out.push(build(name))
    const tail = seg.text.slice(idx + name.length)
    if (tail) out.push({ kind: 'text', text: tail })
    replaced = true
  }
  return out
}

const segments = computed<Segment[]>(() => {
  const m = props.mission
  let out: Segment[] = [{ kind: 'text', text: missionText(m.description) }]
  out = inlineLink(
    out,
    m.targetPlayer?.name,
    m.targetPlayer?.id ? { name: 'player-profile', params: { userId: m.targetPlayer.id } } : null,
  )
  const map = m.targetMap
  const mapTo: RouteLocationRaw | null = map?.mapId
    ? buildDifficultyRoute(map)
    : null
  out = inlineLink(out, map?.songName, mapTo)
  return inlineHint(out)
})

function handleLinkClick() {
  emit('navigate')
}
</script>

<template>
  <article ref="row" class="mission-row" :class="{ 'mission-row--done': isCompleted, 'mission-row--swapped': swapped }"
    :aria-busy="rerollStep === 'rolling'" @animationend.self="swapped = false">
    <div ref="content" class="mission-row__content">
      <h3 class="mission-row__title replace">
        <Transition name="replace">
          <span :key="mission.id" class="mission-row__heading">
            <span class="mission-row__name">{{ mission.name }}</span>
            <span v-if="categoryName" class="mission-row__cat" :style="{ color: categoryColor }">
              {{ categoryName }}
            </span>
          </span>
        </Transition>
      </h3>
      <div class="mission-row__side">
        <MissionRewards :xp-reward="mission.xpReward" :item-reward="mission.itemReward" :size="28" />
        <div v-if="mission.band" class="mission-row__band">
          <RerollButton v-if="rerollStep" ref="rerollButton" :step="rerollStep" :name="mission.name"
            @click="emit('toggleAsk')" />
          <span class="caption">{{ BAND_LABEL[mission.band] }}</span>
        </div>
      </div>

      <p class="caption mission-row__text replace">
        <Transition name="replace">
          <span :key="mission.id" class="mission-row__description">
            <template v-for="(seg, i) in segments" :key="i">
              <router-link
                v-if="seg.kind === 'link'"
                :to="seg.to"
                class="mission-row__link"
                @click="handleLinkClick"
              >{{ seg.text }}</router-link>
              <HintTooltip v-else-if="seg.kind === 'hint'" variant="inline" :text="seg.tip">
                <template #trigger>{{ seg.text }}</template>
              </HintTooltip>
              <template v-else>{{ seg.text }}</template>
            </template>
          </span>
        </Transition>
      </p>

      <div class="mission-row__foot replace">
        <Transition name="replace">
          <div v-if="isCompleted" class="mission-row__done">Completed</div>
          <div v-else-if="rerollStep === 'asking'" class="mission-row__ask" @keydown.esc.stop="emit('toggleAsk')">
            <span class="mission-row__question">{{ rerollQuestion }}</span>
            <BaseButton ref="keepButton" size="sm" @click="emit('toggleAsk')">Keep</BaseButton>
            <BaseButton size="sm" variant="primary" @click="emit('reroll')">Reroll</BaseButton>
          </div>
          <div v-else-if="hasBar" :key="mission.id" class="mission-row__status">
            <ProgressBar :value="progress / target" />
            <span class="mission-row__counter">{{ counterLabel }}</span>
          </div>
        </Transition>
        <Transition name="replace">
          <p v-if="rerollError" class="error-text mission-row__error" role="alert">{{ rerollError }}</p>
        </Transition>
      </div>
    </div>
  </article>
</template>

<style scoped>
.mission-row {
  padding: var(--space-sm) var(--space-md);
}

.mission-row--swapped {
  animation: row-highlight calc(var(--dur-move) * 2) var(--ease-out);
}

.mission-row__content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: var(--space-md);
}

.mission-row__side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  grid-row: span 2;
}

.mission-row__band {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.mission-row__text {
  grid-column: 1;
}

.mission-row__description {
  display: block;
}

.mission-row__description,
.mission-row__foot > * {
  padding-top: 6px;
}

.mission-row__foot {
  grid-column: 1 / -1;
}

.mission-row__title,
.mission-row__text,
.mission-row__foot,
.mission-row :deep(.mission-rewards__xp) {
  transition: opacity var(--dur-fast) var(--ease-out);
}

.mission-row[aria-busy='true'] :is(.mission-row__title, .mission-row__text, .mission-row__foot),
.mission-row[aria-busy='true'] :deep(.mission-rewards__xp) {
  opacity: 0.5;
}

.mission-row--done .mission-row__name {
  color: var(--text-secondary);
}

.mission-row__title {
  margin: 0;
  min-width: 0;
  font-family: var(--font-sans);
  font-size: var(--text-body);
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-primary);
}

.mission-row__heading {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.mission-row__cat {
  font-size: var(--text-caption);
  flex-shrink: 0;
}

.mission-row__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.mission-row__link {
  color: var(--text-primary);
  font-weight: 500;
  text-decoration: none;
  border-bottom: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
  transition: color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}

.mission-row__link:hover {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

.mission-row__status,
.mission-row__ask {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.mission-row__status {
  --bar-height: 4px;
  --bar-color: var(--accent);
}

.mission-row__ask {
  margin-bottom: -10px;
}

.mission-row__question {
  flex: 1;
  font-size: var(--text-caption);
  color: var(--text-primary);
}

.mission-row__error {
  text-wrap: balance;
}

.mission-row__counter {
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
  white-space: nowrap;
}

.mission-row__done {
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--success);
}
</style>
