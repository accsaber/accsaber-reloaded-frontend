<script setup lang="ts">
import '@/wiki/components/demo.css'
import { buildSnipePlaylistUrl, getClosestScores } from '@/api/snipe'
import BaseButton from '@/components/common/BaseButton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import SnipeList from '@/components/domain/SnipeList.vue'
import UserPicker from '@/components/domain/UserPicker.vue'
import { useAuthStore } from '@/stores/auth'
import type { SnipeComparisonResponse } from '@/types/api/snipe'
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    sniperId: string
    sniperName: string
    targetId: string
    targetName: string
    rows?: number
  }>(),
  { rows: 3 },
)

const authStore = useAuthStore()

const pickedId = ref<string | null>(null)
const pickedName = ref<string | null>(null)

const activeTargetId = computed(() => pickedId.value ?? props.targetId)
const activeTargetName = computed(() => pickedName.value ?? props.targetName)

const comparisons = ref<SnipeComparisonResponse[]>([])
const loading = ref(true)
const failed = ref(false)

const samePlayer = computed(() => props.sniperId === activeTargetId.value)

let loadSeq = 0

async function load() {
  if (samePlayer.value) {
    comparisons.value = []
    loading.value = false
    return
  }
  const seq = ++loadSeq
  loading.value = true
  failed.value = false
  try {
    const page = await getClosestScores(props.sniperId, activeTargetId.value, {
      page: 0,
      size: props.rows,
    })
    if (seq !== loadSeq) return
    comparisons.value = page.content
  } catch {
    if (seq !== loadSeq) return
    comparisons.value = []
    failed.value = true
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

function onPick(user: { userId: string; userName: string } | null) {
  pickedId.value = user?.userId ?? null
  pickedName.value = user?.userName ?? null
}

const playlistUrl = computed(() =>
  buildSnipePlaylistUrl(props.sniperId, activeTargetId.value, { size: props.rows }),
)

const viewerIsSniper = computed(
  () => authStore.isLoggedIn && authStore.userId === props.sniperId,
)

const liveRoute = computed(() =>
  viewerIsSniper.value
    ? `/players/${activeTargetId.value}/snipe`
    : `/players/${activeTargetId.value}`,
)

const liveLabel = computed(() =>
  viewerIsSniper.value
    ? `Open the full page against ${activeTargetName.value}`
    : `Find this on ${activeTargetName.value}'s profile`,
)

watch([() => props.sniperId, activeTargetId], load, { immediate: true })
</script>

<template>
  <figure class="wiki-demo board" data-wiki-raw>
    <div class="board__head">
      <div class="board__pair">
        <span class="field-label">Sniping</span>
        <span class="board__names">
          <strong>{{ sniperName }}</strong> against <strong>{{ activeTargetName }}</strong>
        </span>
      </div>
      <UserPicker
        class="board__picker"
        :model-value="pickedId"
        placeholder="Pick a different target..."
        @select="onPick"
      />
    </div>

    <EmptyState
      v-if="samePlayer"
      message="Pick somebody other than yourself because you can't snipe your own scores."
    />

    <EmptyState
      v-else-if="failed"
      message="Couldn't load this matchup right now. You can find the real one on any player's profile."
    />

    <EmptyState
      v-else-if="!loading && comparisons.length === 0"
      :message="`Nothing to take. You are already ahead of ${activeTargetName} on every map you have both played.`"
    />

    <template v-else>
      <SnipeList
        :comparisons="comparisons"
        :loading="loading && comparisons.length === 0"
        :refreshing="loading && comparisons.length > 0"
        :placeholders="rows"
      />

      <div class="board__actions">
        <BaseButton variant="primary" :href="playlistUrl" aria-label="Download Beat Saber playlist">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 21h14" />
          </svg>
          <span>Download these {{ comparisons.length || rows }} as a playlist</span>
        </BaseButton>
        <RouterLink class="board__live" :to="liveRoute">{{ liveLabel }}</RouterLink>
      </div>
    </template>
  </figure>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.board__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-lg);
  flex-wrap: wrap;
}

.board__pair {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 200px;
}

.board__names {
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.board__names strong {
  color: var(--text-primary);
  font-weight: 600;
}

.board__picker {
  flex: 1;
  max-width: 320px;
}

.board :deep(.snipe-row) {
  background: var(--bg-elevated);
}

.board__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.board__live {
  color: var(--accent);
  font-size: var(--text-caption);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.board__live:hover {
  filter: brightness(1.15);
}

@media (max-width: 560px) {
  .board__picker {
    max-width: none;
  }
}
</style>
