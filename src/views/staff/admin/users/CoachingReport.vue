<script setup lang="ts">
import type { PlayClip, PlayCoachingResponse, PlayFinding, PlaySection } from '@/types/api/plays'
import { formatSection } from '@/utils/chartMetadata'
import { coachingAccuracy } from '@/utils/coaching'
import { formatFixed } from '@/utils/formatters'
import { computed } from 'vue'
import CoachingFinding from './CoachingFinding.vue'

const props = defineProps<{ coaching: PlayCoachingResponse }>()

const byId = computed(() => new Map(props.coaching.findings.map((finding) => [finding.id, finding])))

const groups = computed(() => {
  const { top, findings } = props.coaching
  return [
    { title: 'Top Findings', lead: true, findings: findingsOf(top) },
    { title: 'Other Findings', lead: false, findings: findings.filter(({ id }) => !top.includes(id)) },
  ].filter((group) => group.findings.length)
})

function findingsOf(ids: string[]): PlayFinding[] {
  return ids.map((id) => byId.value.get(id)!)
}

function timeSpan({ from, to }: PlayClip | PlaySection): string {
  return formatSection([Math.floor(from), Math.floor(to)])
}

function clipsLine(label: string, clips: PlayClip[]): string[] {
  return clips.length ? [`${label} at ${clips.map((clip) => `${timeSpan(clip)} (note ${clip.note})`).join(', ')}`] : []
}

function detailsOf({ id, kind, cost, notes, worst, best }: PlayFinding): string[] {
  return [
    `${id}, ${kind}, cost ${formatFixed(cost, 2)}%, ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`,
    ...clipsLine('Worst', worst ?? []),
    ...clipsLine('Best', best ? [best] : []),
  ]
}

function sectionLine(section: PlaySection): string {
  const { missed, difficulty, firstNote, lastNote } = section
  return [
    coachingAccuracy(section),
    `${missed} missed`,
    difficulty != null && `difficulty ${formatFixed(difficulty, 2)}`,
    `notes ${firstNote} to ${lastNote}`,
  ].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="report">
    <p v-if="!groups.length" class="caption">No findings on this play</p>
    <section v-for="group in groups" :key="group.title" class="report__group">
      <h2 class="field-label">{{ group.title }}</h2>
      <CoachingFinding v-for="finding in group.findings" :key="finding.id" :finding="finding" :lead="group.lead">
        <p v-for="line in detailsOf(finding)" :key="line" class="caption">{{ line }}</p>
      </CoachingFinding>
    </section>

    <section class="report__group">
      <h2 class="field-label">Sections</h2>
      <div v-for="section in coaching.sections" :key="section.from" class="report__section">
        <h3 class="card-title">{{ timeSpan(section) }}</h3>
        <p class="caption">{{ sectionLine(section) }}</p>
        <p v-for="finding in findingsOf(section.findings)" :key="finding.id">
          {{ finding.text }} <span class="caption">{{ finding.id }}</span>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.report {
  display: grid;
  gap: var(--space-xl);
}

.report__group {
  display: grid;
  gap: var(--space-lg);
}

.report__section {
  display: grid;
  gap: var(--space-xs);
}
</style>
