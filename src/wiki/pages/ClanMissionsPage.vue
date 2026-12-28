<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const SHARED: WikiCompareRow[] = [
  { label: 'Clan scores', values: ['New PBs on any ranked map', '2 PBs'] },
  { label: 'Clan maps', values: ['Every ranked map you play, each attempt counts', '4 plays'] },
  { label: 'Clan playtime', values: ['Minutes in ranked maps, restarts and quits too (plugin v1.2.3+)', '12 minutes'] },
  { label: 'Clan XP drive', values: ['XP from almost anything', '1,500 XP'] },
  { label: 'Mission grind', values: ['Your own dailies and weeklies', '1 mission'] },
  { label: 'Back to the oldies', values: ["PBs on maps you haven't PB'd in 60 days, new maps too", '1 PB'] },
  { label: 'Map tour', values: ['Different maps that nobody in the clan played in the last 14 days', '2 maps'] },
  { label: 'True, Standard and Tech Acc push', values: ['New PBs in that category', '1 PB'] },
  { label: 'True, Standard and Tech Acc infighting', values: ['PBs that snipe a clanmate in that category', '1 PB'] },
  { label: 'All together now', values: ['Members who finish the map of the day on the same day', 'Finish it once, any day'] },
]
</script>

<template>
  <WikiProse>
    <p>
      Your clan gets 3 missions every week and they reset on Monday at 4am UTC. These are separate
      from your own <RouterLink to="/wiki/missions">missions</RouterLink>.
    </p>
    <p>A new clan gets its first missions 2 days after it's made, even mid-week.</p>

    <WikiHeading id="shared">Shared missions</WikiHeading>
    <p>
      Most of them are one big counter for the whole clan that everyone's plays add to. The target is
      around 80% of what your clan does in a usual week. For that we look at the last 4 weeks, skip
      the empty ones and take the one in the middle, only with the people that are in the clan right
      now. If there's less than 2 weeks to look at, it goes by how many members you've got.
    </p>
    <WikiCompareTable :columns="['What counts', 'To get the reward']" :rows="SHARED" />
    <p>
      To get the reward you need at least half of one member's share, and it can be less than what the
      table says if your clan has a small target.
    </p>
    <p>
      Two of them have their own target. Infighting asks for 40% of the PBs your clan usually gets in
      that category (sniping three clanmates with one PB is still 1). All together now needs 30% of
      the members who usually play to finish the
      <RouterLink to="/wiki/missions#map-of-the-day">map of the day</RouterLink> on the same day, 2
      at least unless only one of you plays.
    </p>
    <p>
      The XP drive counts XP from plays, milestones, campaigns, events and basically every other
      mission. XP from clan missions and clan wars doesn't count.
    </p>

    <WikiHeading id="everyone-sets-scores">Everyone sets scores</WikiHeading>
    <p>
      Instead of one counter everyone gets their own card, and how many PBs it asks for depends on
      your own usual week. Your card gives its own XP when you clear it, and the clan clears the
      mission once enough of you finish theirs (60% of the members who usually get a PB in a week).
    </p>
    <p>If you join mid-week your card shows up next time you log in.</p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      When the clan finishes one it gets 70 clan XP and during a season it also gets 100 standing.
      Everyone who helped enough gets 150 XP (it shows as Clan XP on your profile) and some missions give a
      crate too.
    </p>
    <p>If you leave the clan you're out of its missions too.</p>
  </WikiProse>
</template>
