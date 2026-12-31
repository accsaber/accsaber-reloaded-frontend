<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import type { CategoryCode } from '@/types/display'
import WikiCompareTable from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiMissionForge from '@/wiki/components/WikiMissionForge.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import type { ForgeProfile } from '@/wiki/forge/stages'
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
    ? `${pickFailedName.value} doesn't have any ranked plays, so we went back to the default profile.`
    : null,
)

const BAND_ROWS = [
  { label: 'Chance on a daily slot', values: ['30%', '40%', '25%', '5%'] },
  { label: 'Where it aims on the leaderboard', values: ['slightly below your level', 'right at your level', 'well above your level', 'the top end of what you could do'] },
  { label: 'Ceiling against your best play', values: ['96%', '97%', '98%', '100.5%'] },
  { label: 'Streak on one map, against your usual', values: ['half', '70%', '90%', 'all of it'] },
]

async function buildProfile(userId: string, name: string, real: boolean) {
  const { getUserSkill, getUserAllStatistics } = await import('@/api/users')
  const [skill, stats] = await Promise.all([
    getUserSkill(userId),
    getUserAllStatistics(userId),
  ])
  const statsById = new Map(stats.categories.map((c) => [c.categoryId, c]))
  const skills = skill.skills.map((s) => {
    const categoryId = categoryStore.getCategoryId(s.categoryCode as CategoryCode) ?? ''
    const own = statsById.get(categoryId)
    return {
      categoryId,
      categoryCode: s.categoryCode,
      categoryName: s.categoryName,
      skillLevel: s.skillLevel,
      rawApForOneGain: s.components.rawApForOneGain,
      topAp: s.components.topAp,
      rankedPlays: own?.rankedPlays ?? 0,
      ranking: own?.ranking ?? 0,
    }
  })
  const overall = skills.find((s) => s.categoryCode === 'overall')
  const categories = skills.filter((s) => s !== overall && s.rankedPlays > 0 && s.rawApForOneGain > 0)
  if (!overall || !categories.length) return null
  return { name, real, userId, overall, categories } satisfies ForgeProfile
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
      Missions are made from your own scores, so they usually ask for a bit more than what you
      normally do. You'll find them in the missions menu in the navbar, and on the event page when
      there's an event going on.
    </p>

    <WikiHeading id="rhythm">Dailies &amp; Weeklies</WikiHeading>
    <p>
      You get two dailies and they reset at 4am UTC. Weeklies reset on Mondays at the same time and
      there's one for each category you've played (if you only play Tech that's just one). One of
      your weeklies is always extreme!
    </p>
    <p>
      Anything you don't finish is gone after the reset, progress included. And no, logging out and
      back in won't get you new ones.
    </p>
    <p>
      You can reroll the ones you don't like though! You get 3 rerolls a week for dailies and weeklies
      together and they reset on Mondays too. The new mission is completely random so the type, the
      category and the XP can change, or you can get the same type again... Only the band and the item
      stay the same, and you lose any progress you had.
    </p>
    <p>
      Missions about 115s, cuts, playtime or restarts are only for players with the AccSaber plugin
      (PC).
    </p>

    <WikiHeading id="what-counts">What Counts</WikiHeading>
    <p>
      Missions and milestones always use the same few words, and completing a map isn't the same as
      passing it.
    </p>
    <table>
      <thead>
        <tr>
          <th>If it says</th>
          <th>It means</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>PB</td>
          <td>A new best on the map, your first score there counts too</td>
        </tr>
        <tr>
          <td>Complete</td>
          <td>You got to the end, with No Fail or not</td>
        </tr>
        <tr>
          <td>Pass</td>
          <td>You got to the end without No Fail</td>
        </tr>
        <tr>
          <td>Partial attempt</td>
          <td>You left at 75% of the map or later</td>
        </tr>
        <tr>
          <td>Any attempt</td>
          <td>Any play on the map, restarts and quits too</td>
        </tr>
      </tbody>
    </table>

    <WikiHeading id="map-of-the-day">Map of the Day</WikiHeading>
    <p>
      One ranked map every day, the same one for everyone, and the categories take turns. Pass the
      map before 4am UTC and any score counts.
    </p>
    <p>
      It starts at 50 XP and goes up by 10 for every player that passes the map, up to 1000. You get
      the XP when the day ends, so it doesn't matter if you were the first one or the last.
    </p>

    <WikiHeading id="forge">Forge</WikiHeading>
    <p>
      This makes a mission in front of you with the same steps the game follows. It uses your
      profile but you can pick anyone else.
    </p>
    <WikiMissionForge
      v-model:target="pickedUserId"
      :profile="profile"
      :target-notice="pickNotice"
      @pick="onPick"
    />

    <WikiHeading id="bands">Bands</WikiHeading>
    <p>
      Every mission is easy, medium, hard or extreme, the word under the reward. We call it a band
      because maps already have difficulties, and an easy mission on an Expert+ map would've been
      confusing. A higher band has a harder target and gives more XP.
    </p>
    <WikiCompareTable
      :columns="['Easy', 'Medium', 'Hard', 'Extreme']"
      :rows="BAND_ROWS"
    />
    <p>
      Those ceilings are a bit lower if you're under 70 skill in the category (more or less), except
      for extreme. We also check how you do on maps around the same complexity to not ask for
      something way out of reach.
    </p>
    <p>
      The band can change too. If you already have a PB on the map, AP and accuracy missions look
      at how good it is for you: one of your top plays brings the band closer to extreme and a map
      you barely tried brings it down.
    </p>
    <p>
      PB missions only look at the PB you have to beat. If it has more AP than 90% of your scores in
      the category it's extreme, from 80% it's hard, from 40% it's medium and the rest are easy, even
      if it was your extreme weekly. PB missions on a map you've never played are always easy,
      completing it is already a PB.
    </p>

    <WikiHeading id="snipes">Snipes</WikiHeading>
    <p>
      Beat someone's score on a map. We look for scores close to the AP we'd ask you for anyway, from
      players around your skill (5 points away at most on easy, up to 18 on extreme), and you get one
      of the 3 closest. Bigger gaps give more XP, up to 1.5x.
    </p>
    <p>
      There's also Take It Back, for when someone sniped you on a map this week, and then Friendly
      Fire and Catching Up, where you have to snipe a clanmate or another player on some maps of a
      category. How many depends on how often you usually snipe that person, and you choose which maps.
    </p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      It depends on your skill in the category, so your friend can have the exact same mission and
      get a different amount of XP. The type of mission and the band change it too, and weeklies give
      way more than dailies.
    </p>
    <p>
      During events some of them come with an item, no matter the band. Around 1 in 5 give you the
      event's crate, and around 1 in 7 of the rest give some other item.
    </p>

    <WikiHeading id="fewer">Empty Slots</WikiHeading>
    <p>
      Most of the time it's because you haven't played in the last 3 months.
    </p>
    <p>
      If your account is new, it's probably that we don't have a map for you yet. We start from the
      AP you need to raise your total by 1, and at the beginning that's so low that even our easiest
      map gives more. Keep playing and it fixes itself (the forge above tells you if that's what's
      happening).
    </p>
    <p>
      Other than that it's extremely rare. When a target makes no sense for you (too small, already
      beaten, a world record way below your level, 115 streaks under 3 notes...) we try a different
      mission, and the slot is only empty if none of them work.
    </p>

    <WikiHeading id="events">Event Missions</WikiHeading>
    <p>
      These have nothing to do with your scores. Everyone gets the same targets and there's new ones
      each week, more on that in <RouterLink to="/wiki/events">Events</RouterLink>.
    </p>
  </WikiProse>
</template>
