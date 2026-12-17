<script setup lang="ts">
import StatBlock from '@/components/common/StatBlock.vue'
import { formatCount } from '@/utils/formatters'
import { computed } from 'vue'

export interface SnipeStandings {
  sniper: number
  unplayed: number
  target: number
}

const props = defineProps<{
  standings: SnipeStandings | null
  loading: boolean
}>()

const sides = computed(() => {
  const { sniper, unplayed, target } = props.standings ?? {}
  const total = props.standings ? sniper! + unplayed! + target! : 0
  return [
    { key: 'sniper', label: 'Maps Ahead', count: sniper },
    { key: 'gap', label: 'Unplayed', count: unplayed },
    { key: 'target', label: 'Maps Ahead', count: target },
  ].map((side) => ({
    ...side,
    value: props.loading ? '' : formatCount(side.count),
    share: total ? `${(((side.count ?? 0) / total) * 100).toFixed(0)}%` : '',
  }))
})
</script>

<template>
  <section class="tug" aria-label="Map win standings" :aria-busy="loading">
    <StatBlock v-for="side in sides" :key="side.key" class="tug__stat" :class="`tug__stat--${side.key}`"
      :label="side.label" :value="side.value">
      <span class="caption tug__share">{{ side.share }}</span>
    </StatBlock>

    <div class="tug__rail" aria-hidden="true">
      <div v-for="side in sides" :key="side.key" class="tug__seg" :class="`tug__seg--${side.key}`"
        :style="{ flexGrow: side.count ?? 0 }" />
    </div>
  </section>
</template>

<style scoped>
.tug {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: var(--space-sm) var(--space-md);
}

.tug__stat {
  gap: 0;
  padding: 0;
}

.tug__stat--gap {
  align-items: center;
}

.tug__stat--target {
  align-items: flex-end;
}

.tug__stat--target :deep(.stat-block__value) {
  color: var(--page-accent);
}

.tug__share {
  min-height: 1lh;
}

.tug__rail {
  grid-column: 1 / -1;
  display: flex;
  height: 12px;
  overflow: hidden;
  background: var(--bg-overlay);
  border-radius: var(--radius-xs);
}

.tug__seg {
  flex-basis: 0;
  transition: flex-grow var(--dur-move) var(--ease-in-out);
}

.tug__seg--sniper {
  background: var(--text-primary);
}

.tug__seg--target {
  background: var(--page-accent);
}
</style>
