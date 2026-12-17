<script setup lang="ts">
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import { rawAp } from '@/wiki/apCurve'
import { computed } from 'vue'

const SAMPLE_ACCURACY = 0.96
const SAMPLE_COMPLEXITIES = [2, 4, 6, 8, 10, 12, 14]

const ladder = computed(() =>
  SAMPLE_COMPLEXITIES.map((complexity, index) => {
    const ap = rawAp(SAMPLE_ACCURACY, complexity)
    const previous = index === 0 ? null : rawAp(SAMPLE_ACCURACY, SAMPLE_COMPLEXITIES[index - 1])
    return {
      complexity: complexity.toFixed(1),
      ap: ap.toFixed(0),
      gain: previous === null ? null : (ap - previous).toFixed(0),
    }
  }),
)

const nerfBefore = rawAp(0.965, 9)
const nerfAfter = rawAp(0.965, 8)
const nerfLoss = (nerfBefore - nerfAfter).toFixed(0)
const nerfPercent = ((1 - nerfAfter / nerfBefore) * 100).toFixed(1)
const doubleGain = ((rawAp(0.96, 10) / rawAp(0.96, 5) - 1) * 100).toFixed(0)
</script>

<template>
  <WikiProse>
    <p>
      The same 96% gives you different AP on two different maps, and complexity is the reason. It's
      the number every ranked difficulty has for how hard it is to hit cleanly: the more technical
      and dense it is the higher it goes, basically anything that makes it hard to keep your swings
      consistent.
    </p>

    <WikiHeading id="what-it-does">Complexity &amp; AP</WikiHeading>
    <p>
      What a 96% gives on each complexity:
    </p>
    <table>
      <thead>
        <tr>
          <th>Complexity</th>
          <th>AP for a 96% score</th>
          <th>Gained over the row above</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in ladder" :key="row.complexity">
          <td>{{ row.complexity }}</td>
          <td>{{ row.ap }}</td>
          <td>{{ row.gain ? `+${row.gain}` : '' }}</td>
        </tr>
      </tbody>
    </table>
    <p>
      Complexity is added on top of your AP instead of multiplying it, that's why every step is the
      same. Most of the AP comes from your accuracy, so a map with complexity 10 only gives about
      {{ doubleGain }}% more than one with 5.
    </p>

    <WikiHeading id="reweights">Reweights</WikiHeading>
    <p>
      Sometimes the complexity a map got ranked with doesn't match how hard it is to play. The
      ranking team can change it afterwards, and that's a reweight.
    </p>
    <p>
      There's usually one every month for the batch before last (in August we'd go over the maps
      from July), and from time to time a global one for every ranked map, with no fixed schedule.
    </p>

    <WikiHeading id="what-changes">Buffs &amp; Nerfs</WikiHeading>
    <p>
      Buff if the complexity goes up, nerf if it goes down. Your score stays the same but its AP
      gets recalculated, and with it the map's leaderboard, your totals, ranks, milestones and the
      XP that score gave you.
    </p>
    <p>
      A 96.5% on a map that goes from 9.0 to 8.0 would go from {{ nerfBefore.toFixed(0) }} AP to
      {{ nerfAfter.toFixed(0) }}, so you'd lose {{ nerfLoss }} AP (around {{ nerfPercent }}%).
    </p>

    <WikiHeading id="history">Complexity History</WikiHeading>
    <p>
      You can find it in the Statistics tab of any map, with every complexity it's ever had. INITIAL
      is the one it was ranked with and the rest are marked as BUFF or NERF, with the old and new
      numbers.
    </p>
    <p>
      Your own plays will say Reweighted in their <RouterLink
      to="/wiki/score-history">history</RouterLink> too.
    </p>
  </WikiProse>
</template>
