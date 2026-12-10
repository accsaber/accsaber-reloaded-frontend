<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiPlayOutcome from '@/wiki/components/WikiPlayOutcome.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const DEMO_MAX_SCORE = 1015565
const DEMO_COMPLEXITY = 8
const DEMO_PB = 968849
const DEMO_INITIAL = 975000

const OUTCOME_COLUMNS = ['First clear', 'New best', 'Worse run', 'Quit early']

const OUTCOME_ROWS: WikiCompareRow[] = [
  { label: 'Becomes your best play', values: [true, true, false, false] },
  { label: 'Changes your AP', values: [true, true, false, false] },
  {
    label: 'Gives XP',
    values: ['25 + full bonus', '25 + boosted gain', '25 flat', '25 flat'],
  },
  { label: 'Saved to your history', values: [true, true, true, true] },
  {
    label: 'Counts toward milestones',
    values: [true, true, 'Some of them', 'Some of them'],
  },
  {
    label: 'Counts toward missions',
    values: [true, true, 'Play count and streak', 'Play count and streak'],
  },
]

const HISTORY_LABELS = [
  ['Current PB', 'The play your AP comes from right now.'],
  ['Previous PB', 'It was your best until you beat it.'],
  ['Worse attempt', "You finished the map and didn't beat your best."],
  ['Quit early', "You didn't reach the end of the map."],
  ['Reweighted', "The map's complexity changed so the play's AP was recalculated."],
  ['XP recomputed', "The XP formula changed so the play's XP was recalculated."],
  ['Merged account', 'The play is from an account that was merged into yours.'],
]
</script>

<template>
  <WikiProse>
    <p>
      Only your best play on a map counts for your AP. Every other play you've submitted on that map
      is saved below it and you can see all of them from any score on your profile.
    </p>
    <p>
      The <RouterLink to="/wiki/getting-your-scores-counted">AccSaber plugin</RouterLink> is the only source that sends
      plays that weren't a new best. With BeatLeader or ScoreSaber we only get your best play on
      each map and any previous bests.
    </p>

    <WikiHeading id="which-play-counts">Which play counts</WikiHeading>
    <p>
      A new play is compared against your current best on that difficulty by score, before any
      modifier multiplier (not by accuracy or AP). It has to beat the old score so a tie keeps the
      play you already had.
    </p>
    <WikiPlayOutcome
      :max-score="DEMO_MAX_SCORE"
      :complexity="DEMO_COMPLEXITY"
      :pb-score="DEMO_PB"
      :initial-score="DEMO_INITIAL"
    />
    <p>
      If a play gets to us from the plugin and then again through a <RouterLink
      to="/wiki/getting-your-scores-counted">BeatLeader backfill</RouterLink>, the second copy
      gets merged into the first.
    </p>

    <WikiHeading id="xp-per-play">XP per play</WikiHeading>
    <p>
      Every completed play gives XP and there are three amounts:
    </p>
    <table>
      <thead>
        <tr>
          <th>The run</th>
          <th>What you get</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Your first clear of the map</td>
          <td>The flat 25 plus the full accuracy bonus</td>
        </tr>
        <tr>
          <td>A new best on a map you had already cleared</td>
          <td>The flat 25 plus 1.5x the bonus you gained</td>
        </tr>
        <tr>
          <td>Anything that isn't a new best</td>
          <td>The flat 25</td>
        </tr>
      </tbody>
    </table>
    <p>
      Going from 94% to 96% on a map you already cleared gives XP for the 2% you gained (1.5x). <RouterLink to="/wiki/xp-and-levels">XP
      &amp; Levels</RouterLink> explains where XP comes from.
    </p>

    <WikiHeading id="what-still-counts">Quitting early</WikiHeading>
    <WikiCompareTable :columns="OUTCOME_COLUMNS" :rows="OUTCOME_ROWS" />
    <p>
      Quit early is a restart, a quit to menu or a fail. The plugin submits those by default and
      you can turn that off with Disable incomplete submissions in its leaderboard settings.
    </p>

    <WikiHeading id="legend">Reading your history</WikiHeading>
    <p>
      Every entry in a score's history has a label:
    </p>
    <table>
      <thead>
        <tr>
          <th>Label</th>
          <th>What happened</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="[label, meaning] in HISTORY_LABELS" :key="label">
          <td>{{ label }}</td>
          <td>{{ meaning }}</td>
        </tr>
      </tbody>
    </table>

    <WikiHeading id="rank-drift">Rank when set</WikiHeading>
    <p>
      Each play saves the leaderboard position it had the day you set it. The score detail shows
      it as set as #N when it's different from where the play is today. That happens when other
      people set scores above yours, scores above yours get beaten or a map leaves the ranked pool.
    </p>
  </WikiProse>
</template>
