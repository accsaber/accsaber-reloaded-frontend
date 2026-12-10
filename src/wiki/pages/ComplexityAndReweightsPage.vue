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
      Every ranked difficulty has a complexity and that number decides how much your accuracy on it
      is worth. Two players with the same 96% on two different maps will get different AP.
    </p>

    <WikiHeading id="what-drives-it">What makes a map complex</WikiHeading>
    <p>
      Complexity is about how hard a map is to hit cleanly. Technicality and note density make it go
      up, basically anything that makes it harder to keep your swings consistent.
    </p>

    <WikiHeading id="what-it-does">What complexity does to your AP</WikiHeading>
    <p>
      The same 96% score across the whole complexity range:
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
      Each step gives the same amount because complexity is added to your AP and not multiplied.
      Most of your AP already comes from the curve before complexity is added so going from
      complexity 5 to complexity 10 only raises your AP by about
      {{ doubleGain }}%.
    </p>

    <WikiHeading id="reweights">Reweights</WikiHeading>
    <p>
      A reweight is the ranking team changing a map's complexity after it's already ranked. Maps sometimes end
      up with a complexity that doesn't match how hard they are to play and a reweight fixes that.
    </p>
    <p>
      Usually there's a monthly round over the batch before last. A round in August would go over
      the maps released in July. Every so often there's a global reweight over every ranked map at
      once and that one has no fixed schedule.
    </p>

    <WikiHeading id="what-changes">What a reweight does to your scores</WikiHeading>
    <p>
      A complexity going up is a buff and one going down is a nerf. Your score itself doesn't
      change.
    </p>
    <p>
      Every score on that difficulty gets its AP recalculated and the map's leaderboard is
      reordered. After that your category total, your rank, your Overall rank, milestones and the XP
      those scores gave all get updated.
    </p>
    <p>
      For example, a 96.5% on
      a map nerfed from 9.0 down to 8.0 goes from {{ nerfBefore.toFixed(0) }} AP to {{
      nerfAfter.toFixed(0) }} AP. This is {{ nerfLoss }} AP less (about {{ nerfPercent }}%) and the
      XP changes with it.
    </p>

    <WikiHeading id="history">Checking a map's history</WikiHeading>
    <p>
      Open any map and go to its Statistics tab. The Complexity History there lists every value the
      map has ever had. The one it launched with is tagged INITIAL and every change after that is a
      BUFF or NERF with the old and new numbers side by side.
    </p>
    <p>
      On your own scores a play that was reweighted is labelled Reweighted in its history. The <RouterLink
      to="/wiki/score-history">Score History</RouterLink> page explains that.
    </p>
  </WikiProse>
</template>
