<script setup lang="ts">
import type { PlayFinding } from '@/types/api/plays'
import { coachingAccuracy } from '@/utils/coaching'
import { computed } from 'vue'

const props = defineProps<{
  finding: PlayFinding
  lead?: boolean
}>()

const accuracy = computed(() => coachingAccuracy(props.finding))
</script>

<template>
  <article class="finding">
    <p :class="lead ? 'section-title' : 'card-title'">{{ finding.text }}</p>
    <p v-if="finding.try">{{ finding.try }}</p>
    <p v-if="accuracy" class="caption">{{ accuracy }}</p>
    <slot />
  </article>
</template>

<style scoped>
.finding {
  display: grid;
  gap: var(--space-xs);
  max-width: 65ch;
}
</style>
