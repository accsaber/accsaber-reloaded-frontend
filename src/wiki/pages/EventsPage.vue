<script setup lang="ts">
import WikiFlowDiagram, { type WikiFlowStep } from '@/wiki/components/WikiFlowDiagram.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const WEEK_CYCLE: WikiFlowStep[] = [
  { label: 'You join' },
  { label: 'The week opens', detail: 'its date has arrived' },
  { label: 'You clear every mission in it', detail: "community ones don't count" },
  { label: 'The next week opens' },
  { label: 'You get the bonus', detail: 'once every week is done', accent: 'var(--accent-overall)' },
]
</script>

<template>
  <WikiProse>
    <p>
      Events last a few weeks, with their own missions, rewards and usually a <RouterLink
      to="/wiki/crates">crate</RouterLink> too.
    </p>

    <WikiHeading id="joining">Joining</WikiHeading>
    <p>
      Click Begin Event on the event's page. Anything you played before that won't count. You can
      join late, you'll just start from week 1 like everyone else.
    </p>

    <WikiHeading id="weeks">Weeks</WikiHeading>
    <WikiFlowDiagram :steps="WEEK_CYCLE" />
    <p>
      If the date of the next week has already passed, it'll open as soon as you're done with the
      one you're on.
    </p>

    <WikiHeading id="missions">Missions</WikiHeading>
    <p>
      Same target for everybody, as we make them by hand. They don't reset at 4am like your dailies
      and there's some you'll only see in events (clearing a campaign, playing maps from the newest
      batch...). The repeatable ones give you the reward every time, up to a cap.
    </p>

    <WikiHeading id="community">Community Missions</WikiHeading>
    <p>
      One goal for the whole site where everyone's plays add up. If it gets completed, everyone who
      contributed gets the full reward.
    </p>

    <WikiHeading id="finishing">Finishing the event</WikiHeading>
    <p>
      Complete all the personal missions of every week and you'll get a bonus. Community ones aren't
      needed.
    </p>
  </WikiProse>
</template>
