<script setup lang="ts">
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
</script>

<template>
  <WikiProse>
    <p>
      You're ranked by <RouterLink to="/wiki/weighted-ap">total AP</RouterLink> against everyone
      else, meaning your rank can change without you playing at all.
    </p>

    <WikiHeading id="how-rank-works">Ranks</WikiHeading>
    <p>
      Your rank is the amount of players with more AP than you in that category, plus one. As soon
      as someone passes you both ranks update. For ties, whoever set their best score first goes
      above, and banned or deactivated accounts don't count.
    </p>

    <WikiHeading id="global-and-country">Country Rank</WikiHeading>
    <p>
      Same thing but only with players from your country. You can click either rank on your profile
      and it'll take you to your spot in the leaderboard.
    </p>

    <WikiHeading id="boards">Leaderboards</WikiHeading>
    <p>
      There's one for each <RouterLink to="/wiki/categories">category</RouterLink>, Overall (the
      three of them added together) and XP, which goes by level and total XP and has nothing to do
      with AP. More on that one in <RouterLink to="/wiki/xp-and-levels">XP &amp;
      Levels</RouterLink>.
    </p>
    <p>
      You can filter any of them by country, name, the people you follow or your rivals, or hide
      inactive players. The arrow at the end of a row is how much that player moved in the last
      seven days. If there's none they're in the same spot or haven't been ranked for a full week
      yet.
    </p>

    <WikiHeading id="stats-boards">Stats Page</WikiHeading>
    <p>
      Everything else is in the Stats page: longest 115 streaks, highest AP on a single score,
      highest average AP on a map, most milestones, largest item collections, most crates opened,
      most valuable inventories... It also has a few that come from your <RouterLink
      to="/wiki/score-history">score history</RouterLink>, such as most improvements (overall or on
      one map) and most retried maps.
    </p>
    <p>
      And if it's only one player you're after, that's what <RouterLink
      to="/wiki/snipes">snipes</RouterLink> are for.
    </p>

    <WikiHeading id="inactive">Inactive Players</WikiHeading>
    <p>
      We get the inactive flag from the platform your profile syncs with. Set any score on AccSaber
      and it's gone, and your AP stays the same in the meantime. Inactive players still keep their
      rank number, so if you hide them you'll see gaps.
    </p>
  </WikiProse>
</template>
