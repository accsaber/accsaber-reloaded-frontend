<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const COLUMNS = ['Counts for ranked', 'Your score']

const MODIFIER_ROWS: WikiCompareRow[] = [
  { label: 'No Fail (NF)', values: [true, 'cut in half'] },
  { label: 'Faster Song (FS)', values: [true, 'untouched'] },
  { label: 'Super Fast Song (SF)', values: [true, 'untouched'] },
  { label: 'Ghost Notes (GN)', values: [true, 'untouched'] },
  { label: 'Disappearing Arrows (DA)', values: [true, 'untouched'] },
  { label: 'Pro Mode (PM)', values: [true, 'untouched'] },
  { label: 'One Life (IF)', values: [true, 'untouched'] },
  { label: 'Off Platform (OP)', values: [true, 'untouched'] },
  { label: 'No Obstacles (NO)', values: [false, 'not ranked'] },
  { label: 'No Bombs (NB)', values: [false, 'not ranked'] },
  { label: 'Slower Song (SS)', values: [false, 'not ranked'] },
  { label: 'Small Notes (SN)', values: [false, 'not ranked'] },
]
</script>

<template>
  <WikiProse>
    <p>
      Modifiers never give you extra score on AccSaber. Most of them don't change it at all (play
      with Faster Song or Ghost Notes if you enjoy them) and No Fail cuts it in half.
    </p>

    <WikiHeading id="the-list">Modifier List</WikiHeading>
    <WikiCompareTable :columns="COLUMNS" :rows="MODIFIER_ROWS" />

    <WikiHeading id="banned">Banned Modifiers</WikiHeading>
    <p>
      No Obstacles, No Bombs, Slower Song and Small Notes, as they make accuracy easier than the map
      intends or change what counts as a clean cut. You won't get AP for those plays and they don't
      show on any leaderboard.
    </p>
    <p>
      Some campaigns do ask for banned modifiers. The play counts for the campaign then, and only
      for that.
    </p>
  </WikiProse>
</template>
