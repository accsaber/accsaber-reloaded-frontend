<script setup lang="ts">
import CoverImage from '@/components/common/CoverImage.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import ComplexityBadge from '@/components/domain/ComplexityBadge.vue'
import DifficultyBadge from '@/components/domain/DifficultyBadge.vue'
import MapNameCell from '@/components/domain/MapNameCell.vue'
import { useCategoryStore } from '@/stores/categories'
import type { SnipeComparisonResponse } from '@/types/api/snipe'
import type { ScoreResponse } from '@/types/api/users'
import { formatAccuracy, formatCount, formatRelativeDate, formatSigned } from '@/utils/formatters'
import { buildMapRoute } from '@/utils/mapRoute'
import { getRankClass } from '@/utils/ranking'
import { computed } from 'vue'

const props = defineProps<{
  comparison?: SnipeComparisonResponse
}>()

const emit = defineEmits<{
  'open-detail': [score: ScoreResponse]
}>()

const categoryStore = useCategoryStore()

const row = computed(() => {
  if (!props.comparison) return null
  const { mapDifficulty: map, sniperScore, targetScore, scoreDelta } = props.comparison
  const code = categoryStore.getCategoryCode(map.categoryId) ?? 'overall'
  const accuracy = sniperScore?.accuracy ?? 0
  return {
    map,
    to: buildMapRoute({ ...map, difficultyId: map.id }),
    category: categoryStore.getShortName(code),
    accent: categoryStore.getAccent(code),
    sides: [
      { key: 'sniper', label: 'You', score: sniperScore },
      { key: 'target', label: 'Target', score: targetScore },
    ],
    accGap: formatSigned((targetScore.accuracy - accuracy) * 100, 2),
    apGap: formatSigned(targetScore.ap - (sniperScore?.ap ?? 0), 2),
    scoreGap: formatSigned(scoreDelta, 0),
    reached: targetScore.accuracy ? accuracy / targetScore.accuracy : 0,
  }
})
</script>

<template>
  <article class="snipe-row" :style="{ '--row-accent': row?.accent }">
    <div class="snipe-row__body">
      <template v-if="row">
        <RouterLink class="snipe-row__map" :to="row.to">
          <CoverImage :source="row.map" :alt="row.map.songName" :size="72" />
          <span class="snipe-row__info">
            <MapNameCell class="snipe-row__name" :name="row.map.songName" :sub-name="row.map.songSubName"
              :artist="row.map.songAuthor" :mapper="row.map.mapAuthor" />
            <span class="snipe-row__badges">
              <span class="snipe-row__category">{{ row.category }}</span>
              <DifficultyBadge :difficulty="row.map.difficulty" />
              <ComplexityBadge v-if="row.map.complexity != null" :complexity="row.map.complexity" />
              <span v-if="row.map.characteristic && row.map.characteristic !== 'Standard'" class="caption">
                {{ row.map.characteristic }}
              </span>
            </span>
          </span>
        </RouterLink>

        <button v-for="side in row.sides" :key="side.key" type="button" class="snipe-row__score pressable"
          :class="`snipe-row__score--${side.key}`" :disabled="!side.score"
          @click="side.score && emit('open-detail', side.score)">
          <span class="field-label">{{ side.label }}</span>
          <span class="snipe-row__accuracy">{{ side.score ? formatAccuracy(side.score.accuracy) : '-' }}</span>
          <template v-if="side.score">
            <span class="snipe-row__line">
              <span>{{ side.score.ap.toFixed(2) }} AP</span>
              <span>{{ formatCount(side.score.score) }} pts</span>
            </span>
            <span class="snipe-row__line">
              <span v-if="side.score.rank" class="rank" :class="getRankClass(side.score.rank)">#{{ side.score.rank }}</span>
              <span>{{ formatRelativeDate(side.score.timeSet) }}</span>
            </span>
          </template>
          <span v-else class="snipe-row__line">Not played</span>
        </button>

        <div class="snipe-row__gap">
          <span class="snipe-row__gap-acc">{{ row.accGap }}%</span>
          <span class="snipe-row__line">
            <span>{{ row.apGap }} AP</span>
            <span>{{ row.scoreGap }} pts</span>
          </span>
          <ProgressBar class="snipe-row__bar" :value="row.reached" aria-label="Your accuracy next to theirs" />
        </div>
      </template>
    </div>
  </article>
</template>

<style scoped>
.snipe-row {
  container-type: inline-size;
  background: var(--bg-surface);
  border-radius: var(--radius-card);
}

.snipe-row__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 184px 184px 184px;
  grid-template-areas: 'map sniper gap target';
  align-items: center;
  gap: var(--space-sm);
  height: 116px;
  padding: var(--space-sm) var(--space-md);
}

.snipe-row__map {
  grid-area: map;
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.snipe-row__info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 0;
}

.snipe-row__name :deep(.map-name__song) {
  font-size: var(--text-card-title);
  font-weight: 600;
  transition: color var(--dur-fast) var(--ease-out);
}

.snipe-row__map:hover .snipe-row__name :deep(.map-name__song) {
  color: var(--row-accent);
}

.snipe-row__badges {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
  white-space: nowrap;
}

.snipe-row__category {
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--row-accent);
}

.snipe-row__score,
.snipe-row__gap {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  min-width: 0;
}

.snipe-row__score {
  padding: var(--space-sm) var(--space-sm) 0;
  border: none;
  border-radius: var(--radius-btn);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.snipe-row__score:hover:not(:disabled) {
  background: color-mix(in srgb, var(--text-primary) 5%, transparent);
}

.snipe-row__score:disabled {
  cursor: default;
}

.snipe-row__score--sniper {
  grid-area: sniper;
  align-items: flex-end;
}

.snipe-row__score--target {
  grid-area: target;
  align-items: flex-start;
}

.snipe-row__accuracy {
  font-family: var(--font-mono);
  font-size: var(--text-section-heading);
  font-weight: 500;
  line-height: 1.3;
}

.snipe-row__line {
  display: flex;
  gap: 0 var(--space-sm);
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
  white-space: nowrap;
}

.snipe-row__gap {
  grid-area: gap;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
}

.snipe-row__gap-acc {
  font-family: var(--font-mono);
  font-size: var(--text-stat-lg);
  font-weight: 600;
  line-height: 1.2;
  color: var(--row-accent);
}

.snipe-row__bar {
  --bar-color: var(--row-accent);
  --bar-height: 4px;
  flex: none;
  width: 100%;
}

@container (max-width: 860px) {
  .snipe-row__body {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: 72px 1fr;
    grid-template-areas:
      'map map map'
      'sniper gap target';
    height: 192px;
    padding: var(--space-md);
  }

  .snipe-row__score {
    padding: 0;
  }

  .snipe-row__line {
    flex-wrap: wrap;
  }

  .snipe-row__score--sniper .snipe-row__line {
    justify-content: flex-end;
  }

  .snipe-row__gap .snipe-row__line {
    justify-content: center;
  }
}

@container (max-width: 480px) {
  .snipe-row__body {
    height: 208px;
  }

  .snipe-row__accuracy {
    font-size: var(--text-card-title);
  }

  .snipe-row__gap-acc {
    font-size: var(--text-section-heading);
  }
}
</style>
