<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import WikiSnipeBoard from '@/wiki/components/WikiSnipeBoard.vue'
import { onMounted, ref } from 'vue'

interface Player {
  id: string
  name: string
}

const SORT_COLUMNS = ['What goes to the top']

const SORT_ROWS: WikiCompareRow[] = [
  { label: 'Closest gap', values: ['the smallest accuracy gap'] },
  { label: 'Most AP to gain', values: ['the biggest AP difference'] },
  { label: 'Their AP', values: ['their best scores'] },
  { label: 'Your AP', values: ['your best scores'] },
  { label: 'Leaderboard gap', values: ["the widest rank gap on the map's leaderboard"] },
]

const authStore = useAuthStore()
const categoryStore = useCategoryStore()

const sniper = ref<Player | null>(null)
const target = ref<Player | null>(null)
const resolveFailed = ref(false)

async function resolveSniper(overallId: string): Promise<Player | null> {
  if (authStore.isLoggedIn && authStore.userId) {
    return { id: authStore.userId, name: authStore.userProfile?.name ?? 'You' }
  }
  const { getLeaderboard } = await import('@/api/leaderboards')
  const page = await getLeaderboard(overallId, { page: 24, size: 1 })
  const example = page.content[0]
  return example ? { id: example.userId, name: example.userName } : null
}

onMounted(async () => {
  try {
    await categoryStore.fetchCategories()
    const overallId = categoryStore.getCategoryId('overall')
    if (!overallId) {
      resolveFailed.value = true
      return
    }
    const { getLeaderboard } = await import('@/api/leaderboards')
    const [mine, top] = await Promise.all([
      resolveSniper(overallId),
      getLeaderboard(overallId, { page: 0, size: 2 }),
    ])
    const best = top.content.find((entry) => entry.userId !== mine?.id) ?? top.content[0]
    if (!mine || !best) {
      resolveFailed.value = true
      return
    }
    sniper.value = mine
    target.value = { id: best.userId, name: best.userName }
  } catch {
    resolveFailed.value = true
  }
})
</script>

<template>
  <WikiProse>
    <p>
      Pick a player and get a Beat Saber playlist with the maps where you're closest to beating
      them.
    </p>
    <p>
      These are live scores, yours against the top player if you're logged in. You can change who
      it's against.
    </p>
    <WikiSnipeBoard
      v-if="sniper && target"
      :sniper-id="sniper.id"
      :sniper-name="sniper.name"
      :target-id="target.id"
      :target-name="target.name"
    />
    <p v-else-if="resolveFailed" class="board-error">
      The live example couldn't load right now. You can find the real one on any player's profile.
    </p>
    <SkeletonLoader v-else variant="card" height="320px" />

    <WikiHeading id="what-it-shows">Snipe Page</WikiHeading>
    <p>
      There's a button for it on every profile, next to the ScoreSaber and BeatLeader links. Only
      maps you've both played and where they're ahead will show up.
    </p>

    <WikiHeading id="sorting">Sorting</WikiHeading>
    <p>
      It starts with the closest scores by accuracy, as 5,000 points can be nothing on a long map
      and a lot on a short one. For AP that's not the best order though, you could be 0.02% away on
      a map that gives you almost nothing. Use Most AP to gain for that.
    </p>
    <WikiCompareTable :columns="SORT_COLUMNS" :rows="SORT_ROWS" />
    <p>
      You can reverse any of them with the arrow. A few old scores don't have a rank saved and
      they'll always be at the bottom. The link keeps your sort too, in case you want to share it.
    </p>

    <WikiHeading id="playlist">Playlist</WikiHeading>
    <p>
      Same filters and order as the page, also after syncing it in-game. You can get the top 20, the
      top 50 or All snipes, which gets really long if they're far ahead of you.
    </p>
  </WikiProse>
</template>

<style scoped>
.board-error {
  color: var(--text-secondary);
}
</style>
