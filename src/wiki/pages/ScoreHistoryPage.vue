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
  ['Finished', "You finished the map but it didn't count for the leaderboard, like with a banned modifier."],
  ['Quit, Restarted or Failed', "You didn't reach the end of the map, and the time next to it is where you stopped."],
  ['Quit early', 'Same thing but from an older play or an older version of the plugin.'],
  ['Reweighted', "The map's complexity changed so the play's AP was recalculated."],
  ['XP recomputed', "The XP formula changed so the play's XP was recalculated."],
  ['Merged account', 'The play is from an account that was merged into yours.'],
]
</script>

<template>
  <WikiProse>
    <p>
      Every play you submit on a map is saved, although only the best one gives you AP. You can see
      the rest by opening any score on your profile.
    </p>
    <p>
      To get all of them you need the <RouterLink to="/wiki/getting-your-scores-counted">AccSaber
      plugin</RouterLink>, as BeatLeader and ScoreSaber only send us your personal bests.
    </p>

    <WikiHeading id="which-play-counts">Which play counts</WikiHeading>
    <p>
      Score decides it, without modifier multipliers. We don't look at accuracy or AP here, and if
      you tie your best the old play stays.
    </p>
    <WikiPlayOutcome
      :max-score="DEMO_MAX_SCORE"
      :complexity="DEMO_COMPLEXITY"
      :pb-score="DEMO_PB"
      :initial-score="DEMO_INITIAL"
    />
    <p>
      The same play can come in twice, from the plugin first and from a <RouterLink
      to="/wiki/getting-your-scores-counted">BeatLeader backfill</RouterLink> later. We merge those
      into one.
    </p>

    <WikiHeading id="xp-per-play">XP per play</WikiHeading>
    <p>
      All completed plays give XP. How much depends on the run:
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
      So if you go from 94% to 96% you're getting 1.5x the XP of those 2%, plus the 25. The rest of
      XP sources are in <RouterLink to="/wiki/xp-and-levels">XP &amp; Levels</RouterLink>.
    </p>

    <WikiHeading id="what-still-counts">Quitting early</WikiHeading>
    <WikiCompareTable :columns="OUTCOME_COLUMNS" :rows="OUTCOME_ROWS" />
    <p>
      Restarts, fails and quitting to the menu are all the same here. The plugin sends them by
      default, turn on Disable incomplete submissions in its leaderboard settings if you'd rather
      not.
    </p>
    <p>
      XP, milestones and missions need at least 75% of the map (except 115s and playtime, any
      attempt counts for those). Anything you stopped before that is only visible to you, and you can
      change it with Unfinished plays in your
      <RouterLink to="/settings">settings</RouterLink>.
    </p>

    <WikiHeading id="legend">Labels</WikiHeading>
    <p>
      What each label in your history means:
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
      We save the rank a play had the day you set it, and you'll see it as #N when set on the score
      page if it's changed since. People beat your score, scores above yours get beaten, a map
      leaves the ranked pool...
    </p>
  </WikiProse>
</template>
