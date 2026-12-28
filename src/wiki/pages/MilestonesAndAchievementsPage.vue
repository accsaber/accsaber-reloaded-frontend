<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import WikiSetWalkthrough from '@/wiki/components/WikiSetWalkthrough.vue'
import { onMounted, ref } from 'vue'

const authStore = useAuthStore()
const categoryStore = useCategoryStore()

const player = ref<{ id: string; name: string; isViewer: boolean } | null>(null)
const resolveFailed = ref(false)

onMounted(async () => {
  if (authStore.isLoggedIn && authStore.userId) {
    player.value = {
      id: authStore.userId,
      name: authStore.userProfile?.name ?? 'You',
      isViewer: true,
    }
    return
  }
  try {
    await categoryStore.fetchCategories()
    const overallId = categoryStore.getCategoryId('overall')
    if (!overallId) {
      resolveFailed.value = true
      return
    }
    const { getLeaderboard } = await import('@/api/leaderboards')
    const page = await getLeaderboard(overallId, { page: 24, size: 1 })
    const example = page.content[0]
    if (!example) {
      resolveFailed.value = true
      return
    }
    player.value = { id: example.userId, name: example.userName, isViewer: false }
  } catch {
    resolveFailed.value = true
  }
})
</script>

<template>
  <WikiProse>
    <p>
      Milestones are objectives you complete just by playing, such as play counts, accuracy
      averages, ranks and so on. Alongside them you'll find achievements, which are there for fun
      and ask for wacky scores or silly conditions (pausing on an accuracy map, the same map
      twice in a day...). They share the same sets and all of them give XP.
    </p>
    <p>
      You can pick a set below and see how it gets completed, set bonus included. If you're logged
      in it uses your own completions.
    </p>
    <WikiSetWalkthrough
      v-if="player"
      :user-id="player.id"
      :user-name="player.name"
      :is-viewer="player.isViewer"
    />
    <p v-else-if="resolveFailed" class="walkthrough-error">
      The live board couldn't load right now. You can find all of it on the milestones page.
    </p>
    <SkeletonLoader v-else variant="card" height="420px" />

    <WikiHeading id="tiers">Tiers</WikiHeading>
    <p>
      Bronze, Silver, Gold, Platinum and Diamond, depending on how hard it is, and the XP goes up
      with them. Above Diamond there's Apex, only one per set collection and supposed to look
      impossible.
    </p>

    <WikiHeading id="sets">Sets</WikiHeading>
    <p>
      Milestones are grouped in sets by theme, and completing a whole set gives you the set bonus on
      top, usually more XP than any of the milestones in it. The bonus is only given once. If we add
      a new milestone to a set you had already finished you still keep it.
    </p>

    <WikiHeading id="the-map">Milestones Page</WikiHeading>
    <p>
      You'll see one set at a time, with the rest as cards to the side with your progress on each.
      Sets of the same family like General or Completionist are next to each other, more or less
      from easiest to hardest.
    </p>
    <p>
      For the markers: the icon is what the milestone measures, the frame is its tier, and if it has
      a small colored bar below it only counts scores from that category. Some have lines between
      them as they were designed to lead into each other, but nothing is locked and you can complete
      them in any order.
    </p>

    <WikiHeading id="progress">Progress</WikiHeading>
    <p>
      Every map you complete counts for plays, attempts and streaks even if it's not a PB, and so do
      partial attempts. Completed milestones stay completed, so dropping to a 94% average after
      getting the 95% one doesn't take it away.
    </p>
    <p>
      The percentage on each one is out of everybody that has ever gotten a PB on AccSaber, reason
      why even the easiest ones aren't at 100%.
    </p>
    <p>
      Some have a BL badge, meaning they need data from BeatLeader or the AccSaber plugin, pauses
      for example. With only ScoreSaber you can't get those.
    </p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      XP for your level, and some of them also give items for your profile! You can pin the ones
      you've completed to your profile too, up to 3 (6 for supporters).
    </p>
  </WikiProse>
</template>

<style scoped>
.walkthrough-error {
  color: var(--text-secondary);
}
</style>
