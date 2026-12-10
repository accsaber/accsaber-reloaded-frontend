<script setup lang="ts">
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
</script>

<template>
  <WikiProse>
    <p>
      Your rank comes from comparing your AP against everyone else's so it can change even while
      you're not playing.
    </p>

    <WikiHeading id="how-rank-works">How a rank is decided</WikiHeading>
    <p>
      Your rank in a category is the number of ranked players above you on <RouterLink to="/wiki/weighted-ap">total
      AP</RouterLink> plus one. When somebody below you passes you both ranks update right away.
    </p>
    <p>
      If two players have exactly the same total the one who set their best score first is placed
      ahead. Banned and deactivated accounts aren't counted.
    </p>

    <WikiHeading id="global-and-country">Global and country</WikiHeading>
    <p>
      Country rank is the same count with only the players from your country. Both numbers are on
      your profile and clicking either one takes you to the board at the right page with your row
      highlighted.
    </p>

    <WikiHeading id="boards">The boards</WikiHeading>
    <p>
      Every <RouterLink to="/wiki/categories">category</RouterLink> has its own board and Overall
      ranks you on the three added together. There's also an XP board that ignores AP and ranks by
      level and total XP. <RouterLink to="/wiki/xp-and-levels">XP &amp; Levels</RouterLink> explains
      how you get XP.
    </p>
    <p>
      They all have the same filters: a single country, a search by name, only the people you follow
      or your rivals and hiding inactive players. The arrow at the end of each row compares where
      that player is now against seven days ago (no arrow means they kept their spot or haven't been
      ranked for a full week yet).
    </p>

    <WikiHeading id="stats-boards">The other boards</WikiHeading>
    <p>
      The Stats page has smaller boards for everything else, like the longest 115 streaks, the
      highest AP ever on one score and the highest average AP on a map. <RouterLink
      to="/wiki/score-history">Score history</RouterLink> has its own boards too (most improvements
      overall, most improvements on one map and most retried maps) and then there's the most
      milestones, the largest item collections, the most crates opened and the most valuable
      inventories.
    </p>
    <p>
      If you want to go after one specific player, check out <RouterLink
      to="/wiki/snipes">snipes</RouterLink>.
    </p>

    <WikiHeading id="inactive">Inactive players</WikiHeading>
    <p>
      An account gets the inactive flag from the platform your profile syncs with and it clears when
      you set any score here. Your AP doesn't change while you're away.
    </p>
    <p>
      Inactive players keep their rank number so hiding them leaves gaps in the numbering.
    </p>
  </WikiProse>
</template>
