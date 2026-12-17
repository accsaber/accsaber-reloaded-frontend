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
      Missions ask you for slightly more than what you usually do. They're in the missions menu in
      the navbar, and during a live event you'll find them on the event page too.
    </p>

    <WikiHeading id="rhythm">Dailies &amp; Weeklies</WikiHeading>
    <p>
      Two dailies, reset at 4am UTC. And one weekly for each category you've played, reset on
      Mondays at 4am UTC, with one of them always being extreme. If you only play Tech you'll have
      just that one. It's very rare to have a day with no dailies, as the first one is always a type
      we can build.
    </p>
    <p>
      When they reset you lose the progress on the ones you didn't finish. Logging out and back in
      won't get you different ones, they depend on your account and the date.
    </p>

    <WikiHeading id="forge">Forge</WikiHeading>
    <p>
      This builds a mission step by step the same way the game does. It uses your profile unless you
      pick someone else.
    </p>
    <WikiMissionForge
      v-model:target="pickedUserId"
      :profile="profile"
      :target-notice="pickNotice"
      @pick="onPick"
    />

    <WikiHeading id="bands">Bands</WikiHeading>
    <p>
      Easy, medium, hard or extreme, the word below the reward. It's how hard the mission is and not
      the map, so we call it a band to not confuse it with difficulties like Expert+. It decides how
      hard the target is and how much XP you get.
    </p>
    <WikiCompareTable
      :columns="['Easy', 'Medium', 'Hard', 'Extreme']"
      :rows="BAND_ROWS"
    />
    <p>
      Extreme is the only one that can ask for more than your best play ever, slightly. Then there's
      a few things that can change the target or the band:
    </p>
    <ul>
      <li>
        Below 70 skill (more or less) in a category, the easy, medium and hard ceilings are lower.
        Extreme stays the same.
      </li>
      <li>
        The map has a ceiling too, based on how you usually score around that complexity.
      </li>
      <li>
        If you have a score on the map, AP and accuracy missions compare it with your best in the
        category. Having to beat one of your top plays brings the band closer to extreme, and for
        maps you barely tried an extreme goes back down.
      </li>
      <li>
        Personal best missions on a map you've never played are always easy, as any score will do.
      </li>
    </ul>

    <WikiHeading id="snipes">Snipes</WikiHeading>
    <p>
      The only missions against another player. We take the AP target any other mission would have
      and look for scores around it, not so close that it's a 2 AP gap and not so far that you
      couldn't get it today. Players with a skill too different from yours are out (5 points on
      easy, up to 18 on extreme), and from the 3 closest to the target one is picked at random. If
      there's nobody, it tries another map.
    </p>
    <p>
      Bigger gaps give more XP, up to 1.5x.
    </p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      The XP depends on your skill level in the category, so a friend with the same mission can get
      a different amount. On top of that there's a multiplier for the type of mission and another
      for the band, and weeklies scale way more than dailies.
    </p>
    <p>
      During live events some also give an item, no matter the difficulty. Around 1 in 5 give the
      event's crate, and if it's not a crate around 1 in 7 give something else.
    </p>

    <WikiHeading id="fewer">Empty slots</WikiHeading>
    <p>
      If you haven't played in the last 3 months, that's most likely why.
    </p>
    <p>
      On new accounts it can also be that there's no map for you yet. We look for maps from the AP
      you'd need to raise your total by 1, and at the start that's below the easiest map we have
      ranked. It fixes itself as you set scores, you can check it in the forge above.
    </p>
    <p>
      Other than that, we skip targets that are too small, that you've already beaten, maps with a
      world record way below your level, and streaks on complexities where you've never had one. It
      then tries with a different type of mission. The slot only stays empty if none of them work
      (extremely rare).
    </p>

    <WikiHeading id="events">Event Missions</WikiHeading>
    <p>
      None of this applies to them. Whoever makes the event sets the targets, same for everyone, and
      they unlock by weeks. More on that in <RouterLink to="/wiki/events">Events</RouterLink>.
    </p>
  </WikiProse>
</template>
