<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import type { CategoryCode } from '@/types/display'
import WikiCompareTable from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiMissionForge from '@/wiki/components/WikiMissionForge.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import type { ForgeProfile } from '@/wiki/useMissionForge'
import { computed, onMounted, ref } from 'vue'

const authStore = useAuthStore()
const categoryStore = useCategoryStore()

const profile = ref<ForgeProfile | null>(null)
const defaultProfile = ref<ForgeProfile | null>(null)
const pickedUserId = ref<string | null>(null)
const pickFailedName = ref<string | null>(null)
let pickSeq = 0

const pickNotice = computed(() =>
  pickFailedName.value
    ? `${pickFailedName.value} has no ranked plays to build from so the forge went back to the default profile.`
    : null,
)

const BAND_ROWS = [
  { label: 'Chance on a daily slot', values: ['30%', '40%', '25%', '5%'] },
  { label: 'Where it aims on the leaderboard', values: ['slightly below your level', 'right at your level', 'well above your level', 'the top end of what you could do'] },
  { label: 'Ceiling against your best play', values: ['96%', '97%', '98%', '100.5%'] },
  { label: 'Streak asked for, against your usual', values: ['half', '70%', '90%', 'all of it'] },
]

async function buildProfile(userId: string, name: string, real: boolean) {
  const { getUserSkill, getUserAllStatistics } = await import('@/api/users')
  const [skill, stats] = await Promise.all([
    getUserSkill(userId),
    getUserAllStatistics(userId),
  ])
  const playsByCategoryId = new Map(stats.categories.map((c) => [c.categoryId, c.rankedPlays]))
  const overallSkillLevel = skill.skills.find((s) => s.categoryCode === 'overall')?.skillLevel ?? 0
  const categories = skill.skills
    .filter((s) => s.categoryCode !== 'overall')
    .map((s) => {
      const categoryId = categoryStore.getCategoryId(s.categoryCode as CategoryCode)
      return {
        categoryId: categoryId ?? '',
        categoryCode: s.categoryCode,
        categoryName: s.categoryName,
        skillLevel: s.skillLevel,
        rawApForOneGain: s.components.rawApForOneGain,
        topAp: s.components.topAp,
        rankedPlays: categoryId ? (playsByCategoryId.get(categoryId) ?? 0) : 0,
      }
    })
    .filter((c) => c.categoryId && c.rankedPlays > 0 && c.rawApForOneGain > 0)
  if (!categories.length) return null
  return {
    name,
    real,
    userId,
    totalXp: stats.totalXp,
    overallSkillLevel,
    categories,
  } satisfies ForgeProfile
}

async function resolveProfile() {
  await categoryStore.fetchCategories()
  if (authStore.isLoggedIn && authStore.userId) {
    try {
      const mine = await buildProfile(authStore.userId, authStore.userProfile?.name ?? 'you', true)
      if (mine) {
        defaultProfile.value = mine
        if (!pickedUserId.value) profile.value = mine
        return
      }
    } catch {
      defaultProfile.value = null
    }
  }
  try {
    const overallId = categoryStore.getCategoryId('overall')
    if (!overallId) return
    const { getLeaderboard } = await import('@/api/leaderboards')
    const page = await getLeaderboard(overallId, { page: 24, size: 1 })
    const example = page.content[0]
    if (!example) return
    defaultProfile.value = await buildProfile(example.userId, example.userName, false)
    if (!pickedUserId.value) profile.value = defaultProfile.value
  } catch {
    defaultProfile.value = null
  }
}

async function onPick(user: { userId: string; userName: string } | null) {
  const seq = ++pickSeq
  pickFailedName.value = null
  if (!user) {
    profile.value = defaultProfile.value
    return
  }
  if (user.userId === profile.value?.userId) return
  profile.value = null
  let built: ForgeProfile | null = null
  try {
    built = await buildProfile(user.userId, user.userName, false)
  } catch {
    built = null
  }
  if (seq !== pickSeq) return
  if (built) {
    profile.value = built
    return
  }
  pickFailedName.value = user.userName
  pickedUserId.value = null
  profile.value = defaultProfile.value
}

onMounted(resolveProfile)
</script>

<template>
  <WikiProse>
    <p>
      Missions are built around what you can do and ask for slightly more than that. You'll find
      them in the missions menu in the navbar and on the event page during a live event.
    </p>
    <WikiHeading id="rhythm">Dailies and weeklies</WikiHeading>
    <p>
      You get two daily missions and they reset at 4am UTC. The first of the two uses templates that
      can always be built so a day with no playable daily is very rare.
    </p>
    <p>
      You get one weekly per category you've played and they reset on Monday at 4am UTC. One of them
      is always extreme. If you only play Tech you get one weekly.
    </p>
    <p>
      At reset you keep what you finished and anything unfinished is replaced, its progress is gone.
      Your missions depend on your account and the date so logging out and back in won't change
      them.
    </p>

    <WikiHeading id="forge">Forge</WikiHeading>
    <p>
      The forge builds a mission the way the game would, one stage at a time. It uses your own
      profile by default but you can pick anyone.
    </p>
    <WikiMissionForge
      v-model:target="pickedUserId"
      :profile="profile"
      :target-notice="pickNotice"
      @pick="onPick"
    />

    <WikiHeading id="bands">Bands</WikiHeading>
    <p>
      A band is the mission's own difficulty (easy, medium, hard or extreme) and it's shown under
      the mission's reward. We call it a band so you don't mix it up with map difficulties like
      Expert+.
    </p>
    <p>
      The band decides how hard the target is and how much XP the mission gives.
    </p>
    <WikiCompareTable
      :columns="['Easy', 'Medium', 'Hard', 'Extreme']"
      :rows="BAND_ROWS"
    />
    <p>
      Extreme is the only band that can ask for slightly more than your best play. If you're under
      about 70 skill in a category the easy, medium and hard ceilings get lowered but extreme
      doesn't.
    </p>
    <p>
      The map has its own ceiling too. The game looks at how you usually score on maps around that
      complexity and won't ask for much more than that.
    </p>
    <p>
      If you already have a score on the map, AP and accuracy missions compare it to your best in
      the category and the band changes with it. Having to beat one of your best plays makes the
      band go up toward extreme and an extreme on a map you barely tried goes back down.
    </p>
    <p>
      On personal best missions the band is always easy if you've never played the map because any
      score on it is a personal best.
    </p>

    <WikiHeading id="snipes">Snipes</WikiHeading>
    <p>
      Snipe missions are the only ones against another player.
    </p>
    <p>
      A target AP is worked out first like for any other map mission and that number sets a range.
      The range has a floor so the snipe isn't a 2 AP gap and a ceiling so it's still something you
      could get today. Anyone whose skill is too far from yours is also removed (5 points on easy
      and up to 18 on extreme).
    </p>
    <p>
      Whoever is left gets ranked by how close they are to the target and one of the closest three
      is picked at random. If nobody is left the map is dropped and another one is tried.
    </p>
    <p>
      The bigger the gap a snipe asks for the bigger the XP bonus on top, up to 1.5x the normal
      reward.
    </p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      Mission XP comes from a curve based on your skill level in the category so two players with
      the same mission get different XP. The template and the band each have their own multiplier
      on top. Weeklies use a much steeper curve than dailies.
    </p>
    <p>
      Missions can also give an item but only during a live event, where roughly 1 in 7 missions
      comes with an item and difficulty has nothing to do with which ones. Before that
      about 1 in 5 rolls the event's crate instead.
    </p>

    <WikiHeading id="fewer">When a slot is empty</WikiHeading>
    <p>
      The most common reason is that you haven't played in the past 3 months.
    </p>
    <p>
      The other reason affects newer accounts. Every map mission starts from the AP you'd need to
      raise your total by 1 and that number decides which part of the ranked pool the map gets
      picked from. Early on that part is below the easiest ranked map so no map missions can be
      built. This fixes itself as you set scores and you can see it in the forge above.
    </p>
    <p>
      Targets also get thrown out if they're under a score you already have, too small or on a map
      whose world record is far below your level. Streak missions compare you against maps of
      similar complexity so a map in a range you've never streaked on gets rerolled. When a
      template fails another one is tried and if they all fail the slot stays empty (extremely
      rare).
    </p>

    <WikiHeading id="events">Event Missions</WikiHeading>
    <p>
      Missions that show up during a live event skip all of this. Their targets are fixed by whoever
      built the event and they're the same for everyone. They unlock in weeks on a schedule and the
      <RouterLink to="/wiki/events">Events</RouterLink> page explains how.
    </p>
  </WikiProse>
</template>
