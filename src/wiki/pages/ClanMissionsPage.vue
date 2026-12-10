<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const SHARED: WikiCompareRow[] = [
  { label: 'Clan scores', values: ['12 new scores', '2 scores'] },
  { label: 'Clan playtime', values: ['37 plays', '4 plays'] },
  { label: 'Clan XP drive', values: ['15,000 XP', '1,500 XP'] },
  { label: 'Mission grind', values: ['15 of your own missions done', '2 of your missions'] },
  { label: 'True Acc push', values: ['2 True Acc scores', '1 score'] },
  { label: 'Standard Acc push', values: ['5 Standard Acc scores', '1 score'] },
  { label: 'Tech Acc push', values: ['4 Tech Acc scores', '1 score'] },
]
</script>

<template>
  <WikiProse>
    <p>
      Your clan gets 3 missions every week and they reset on Monday at 4am UTC. These are separate
      from your own <RouterLink to="/wiki/missions">missions</RouterLink>.
    </p>
    <p>
      A new clan gets its first missions 2 days after it's made, even mid-week. Targets depend on
      how many members you've got when they open.
    </p>

    <WikiHeading id="shared">Shared missions</WikiHeading>
    <p>
      Most of them are one big counter for the whole clan that everyone's plays add to. The targets
      below are for a clan of 5:
    </p>
    <WikiCompareTable :columns="['Target', 'To count as helping']" :rows="SHARED" />
    <p>Bigger clans get bigger targets so a clan of 10 needs double what a clan of 5 does.</p>
    <p>
      The XP drive counts XP from plays, milestones, campaigns, events and basically every other
      mission. XP from clan missions and clan wars doesn't count.
    </p>

    <WikiHeading id="everyone-sets-scores">Everyone sets scores</WikiHeading>
    <p>
      Instead of one counter everyone gets their own card asking for 3 to 6 new scores. Your card
      gives its own XP when you clear it and the clan clears the mission once 1 in 5 members finish
      theirs.
    </p>
    <p>If you join mid-week your card shows up next time you log in.</p>

    <WikiHeading id="rewards">Rewards</WikiHeading>
    <p>
      When the clan finishes one it gets 70 clan XP and during a season it also gets 100 standing.
      Everyone who helped gets 150 XP (it shows as Clan XP on your profile) and some missions give a
      crate too.
    </p>
    <p>If you leave the clan you're out of its missions too.</p>
  </WikiProse>
</template>
