<script setup lang="ts">
import MapRow from '@/components/domain/MapRow.vue'
import type {
  ClanWarParticipantResponse,
  ClanWarPoolEntryResponse,
  ClanWarResponse,
  ClanWarStrikeRulesResponse,
} from '@/types/api/clans'
import type { WarWipe } from '@/utils/clans'
import { buildDifficultyRoute } from '@/utils/mapRoute'
import { defineAsyncComponent } from 'vue'
import type { WarMapBoard } from './useWarMapBoards'

defineProps<{
  entry: ClanWarPoolEntryResponse
  war: ClanWarResponse
  rules: ClanWarStrikeRulesResponse
  viewer: ClanWarParticipantResponse | null
  expanded: string | null
  boards: Record<string, WarMapBoard>
  wipe: WarWipe | null
  expandable: boolean
}>()

const emit = defineEmits<{
  toggle: [mapId: string]
}>()

const WarMapBoardView = defineAsyncComponent(() => import('./WarMapBoard.vue'))
</script>

<template>
  <div class="war-entry">
    <MapRow class="war-entry__map" :map="entry.difficulty" :to="buildDifficultyRoute(entry.difficulty)" />
    <slot />
    <button
      v-if="expandable"
      type="button"
      class="war-entry__expand pressable"
      :aria-expanded="expanded === entry.difficulty.id"
      :aria-label="`War leaderboard for ${entry.difficulty.songName}`"
      @click="emit('toggle', entry.difficulty.id)"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  </div>
  <Transition name="collapse">
    <div v-if="expandable && expanded === entry.difficulty.id && entry.difficulty.maxScore != null" class="collapsible">
      <div>
        <WarMapBoardView
          :war="war"
          :rules="rules"
          :board="boards[entry.difficulty.id]"
          :max-score="entry.difficulty.maxScore"
          :viewer="viewer"
          :wipe="wipe"
        />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.war-entry {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.war-entry__map {
  flex: 1;
}

.war-entry__expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-btn);
  cursor: pointer;
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.war-entry__expand:hover,
.war-entry__expand[aria-expanded='true'] {
  color: var(--text-primary);
  border-color: var(--text-secondary);
}

.war-entry__expand svg {
  transition: transform var(--dur-fast) var(--ease-out);
}

.war-entry__expand[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
</style>
