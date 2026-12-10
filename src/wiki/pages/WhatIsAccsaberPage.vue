<script setup lang="ts">
import CategoryBadge from '@/components/domain/CategoryBadge.vue'
import type { CategoryCode } from '@/types/display'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const CATEGORY_FEELS: { code: CategoryCode; feel: string }[] = [
  { code: 'true_acc', feel: 'slow and deliberate maps where every single cut has room to be perfect' },
  { code: 'standard_acc', feel: 'the middle ground, real flow with precision still in charge' },
  { code: 'tech_acc', feel: 'more demanding patterns that push accuracy to the limit' },
  { code: 'overall', feel: 'all three combined into one rank for the all-rounders' },
]
</script>

<template>
  <WikiProse>
    <p>
      AccSaber is a Beat Saber platform built around one question: how precisely can you cut? Most
      ranked ladders reward many different styles of play and accuracy ends up as an afterthought.
      AccSaber has a hand-picked pool of ranked maps where precision is the entire point.
    </p>
    <p>
      There are leaderboards for every flavor of accuracy, campaigns that guide you through
      curated maps, levels and milestones to chase, items to unlock and a market to trade them
      on.
    </p>
    <p>
      AccSaber has been part of the community for years and this site is a ground-up rebuild of the
      original project, introducing milestones, missions, custom campaigns and a lot of unlockables
      to stimulate progression.
    </p>

    <WikiHeading id="categories">The categories</WikiHeading>
    <p>
      Ranked maps are split into three categories and each one has its own leaderboard. Overall
      combines all three.
    </p>
    <table>
      <thead>
        <tr>
          <th>Category</th>
          <th>What it feels like</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="category in CATEGORY_FEELS" :key="category.code">
          <td>
            <CategoryBadge :category="category.code" />
          </td>
          <td>{{ category.feel }}</td>
        </tr>
      </tbody>
    </table>

    <WikiHeading id="jumping-in">Jumping in</WikiHeading>
    <p>
      The <RouterLink to="/getting-started">Getting Started</RouterLink> page takes you through the process 
      in three steps. If you want to jump straight in, you can check out the <RouterLink to="/maps">Ranked Maps</RouterLink> directly.
    </p>
  </WikiProse>
</template>
