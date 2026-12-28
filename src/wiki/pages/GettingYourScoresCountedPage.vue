<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const PLUGIN_COLUMNS = ['Just BL / SS', 'With the plugin']

const PLUGIN_ROWS: WikiCompareRow[] = [
  { label: 'Ranked scores, AP and rank', values: [true, true] },
  { label: 'Playing campaigns', values: ['PB Only', true] },
  { label: 'Failed and quit runs still give XP', values: [false, true] },
  { label: 'Attempts tracked in your play stats', values: [false, true] },
  { label: 'Wall hits and pauses on your scores', values: ['BeatLeader only', true] },
  { label: 'Watching your replays on the site', values: ['Links only', true] },
  { label: 'Accuracy, timing and swings of every block down to the finest detail', values: [false, true] },
  { label: 'Comparing two attempts block by block', values: [false, true] },
  { label: 'In-game campaigns, leaderboards and missions', values: [false, true] },
]
</script>

<template>
  <WikiProse>
    <p>
      There's no sign up on AccSaber. The first time you set a score on a ranked map your profile
      gets created with your name, avatar and country.
    </p>

    <WikiHeading id="the-journey">How your score gets to AccSaber</WikiHeading>
    <p>
      AccSaber listens to BeatLeader and ScoreSaber live feeds alongside the AccSaber plugin. When you finish a ranked map,
      your score is sent to one of these three sources and we pick it up.
    </p>
    <p>
      If the same play reaches us from more than one of those then whoever reports it first creates
      the score and the others fill in whatever details were missing.
    </p>

    <WikiHeading id="setting-up">Setting up</WikiHeading>
    <p>
      The usual setup is one leaderboard mod, BeatLeader or ScoreSaber. Both work on PC
      and Quest. The <RouterLink to="/getting-started">Getting Started</RouterLink>
      page has all the details, alongside our own leaderboard mod for PC and Quest (lite).
    </p>
    <p>
      You log in on the site through Steam or BeatLeader and you can attach Discord to your account
      for community roles. You can't log in before AccSaber has seen at least one ranked score from
      you.
    </p>

    <WikiHeading id="the-plugin">What the plugin adds</WikiHeading>
    <p>
      Alongside finished plays like BeatLeader and ScoreSaber, the AccSaber plugin reports every
      attempt including runs you failed, quit or restarted. Those attempts never change your
      leaderboard rank but they count for your play stats, and for your XP, missions and milestones
      as long as you got through at least 75% of the map (115 and playtime missions take any
      attempt). The plugin (PC) also has campaigns in-game where you can browse them, track your
      progress and play missions.
    </p>
    <WikiCompareTable :columns="PLUGIN_COLUMNS" :rows="PLUGIN_ROWS" />

    <WikiHeading id="troubleshooting">When a score doesn't show up</WikiHeading>
    <p>The most common reasons are at the top.</p>
    <table>
      <thead>
        <tr>
          <th>Likely cause</th>
          <th>What to do</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>You used a banned modifier</td>
          <td>
            Banned <RouterLink to="/wiki/modifiers">Modifiers</RouterLink> make a play unrankable. Replay it
            without them and it'll count.
          </td>
        </tr>
        <tr>
          <td>The score looks way lower than what you hit</td>
          <td>
            No Fail is allowed but it halves your score before anything else is
            calculated.
          </td>
        </tr>
        <tr>
          <td>The map isn't ranked</td>
          <td>
            Only maps in the ranked pool show up in AccSaber. Look it up on the <RouterLink to="/maps">Maps</RouterLink>
            page and if it isn't there it doesn't count.
          </td>
        </tr>
        <tr>
          <td>Something in your setup blocked it</td>
          <td>
            Practice mode, another mod disabling score submission or quitting before 75% of the map
            (on the plugin) all stop a play from counting.
          </td>
        </tr>
        <tr>
          <td>It just needs a minute</td>
          <td>
            Sometimes you just have to wait a little while. If it is still missing after an hour, please let us
            know in the Discord and we'll help you out!
          </td>
        </tr>
      </tbody>
    </table>
  </WikiProse>
</template>
