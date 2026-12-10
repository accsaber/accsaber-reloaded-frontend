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
      Milestones are the objectives you get just by playing, like play counts, accuracy averages and
      ranks.
    </p>
    <p>
      Achievements are for fun. They ask for wacky scores or silly conditions like pausing on an
      accuracy map or submitting two scores on the same map in a single day.
    </p>
    <p>
      Both are in the same sets and each one has a tier and gives XP when you complete it.
    </p>

    <p>
      Pick any set below to see it complete one by one with the set bonus at the end. It's live data
      and if you're logged in it counts your own completions.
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
      Everything on the board has a tier, from Bronze to Silver, Gold, Platinum and Diamond. The tier
      is roughly how hard it is and higher tiers give more XP. Apex is above all of them and it's used
      once per set collection for the ones that are supposed to look impossible.
    </p>

    <WikiHeading id="sets">Sets and the set bonus</WikiHeading>
    <p>
      Every milestone belongs to a set (a themed group). Finish the whole set and you get the set
      bonus on top of the XP you already got and it's usually more than any single entry in the set.
    </p>
    <p>
      You get the bonus once and you keep it if a new milestone gets added to a set you already
      finished.
    </p>

    <WikiHeading id="the-map">The map on the milestones page</WikiHeading>
    <p>
      The milestones page shows one set at a time and the rest are cards next to it with how far
      along you are. Click one to open it. Families like General and Completionist are together and
      go roughly from easiest to hardest.
    </p>
    <p>
      Every milestone in the open set has its own marker. The icon is what it measures (a play
      count, a best accuracy, a rank...), the frame is the tier and a small colored bar underneath
      means it only counts scores from one category.
    </p>
    <p>
      The lines between markers show which milestones were designed to lead into each other. Nothing
      on that map is locked so you can complete them in any order.
    </p>

    <WikiHeading id="checking">When they get checked</WikiHeading>
    <p>
      Milestones get checked on every score you send in, even the ones worse than your personal
      best. Those still count for anything measured in plays, attempts or streaks.
    </p>
    <p>
      Once something is complete it stays complete. If you get a milestone for a 95% average
      accuracy and then drop to 94% you don't lose it.
    </p>

    <WikiHeading id="completion-percentage">The completion percentage</WikiHeading>
    <p>
      Each entry shows the % of players who've completed it out of everybody who has ever set a
      score here. Even the easiest ones are below 100% and the hard ones are a fraction of a percent.
    </p>

    <WikiHeading id="bl-badge">The BL badge</WikiHeading>
    <p>
      A few entries have a BL badge. Those need details we only get when your score comes through
      BeatLeader, from the mod itself or from the AccSaber plugin. Pauses are the usual example and
      you can't get those with ScoreSaber alone.
    </p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      Everything on the board gives XP for your level, same as score XP and mission XP. Some
      milestones also give an item for your profile.
    </p>
    <p>
      Anything you've finished can be pinned to your profile like pinned scores (3 slots, 6 for
      supporters).
    </p>
  </WikiProse>
</template>

<style scoped>
.walkthrough-error {
  color: var(--text-secondary);
}
</style>
