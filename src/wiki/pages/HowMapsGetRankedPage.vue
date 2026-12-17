<script setup lang="ts">
import WikiFlowDiagram, { type WikiFlowStep } from '@/wiki/components/WikiFlowDiagram.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const PIPELINE: WikiFlowStep[] = [
  { label: 'Someone suggests it', detail: 'anyone can, in the Ranking Hub' },
  { label: 'It enters the queue', detail: 'the team adds it and voting opens' },
  { label: 'The team votes', detail: 'per difficulty and anyone can read the votes' },
  { label: 'Qualified', detail: 'enough votes and a criteria pass' },
  { label: 'Ranked', detail: 'released with the next batch', accent: 'var(--accent)' },
]
</script>

<template>
  <WikiProse>
    <p>
      All the maps that have been suggested, queued or rejected are in the <RouterLink
      to="/ranked-queue">Ranking Hub</RouterLink>, votes included. This is how they get from there
      to being ranked:
    </p>
    <WikiFlowDiagram :steps="PIPELINE" />

    <WikiHeading id="suggesting">Suggesting a map</WikiHeading>
    <p>
      You only need to be logged in. <RouterLink to="/ranked-queue/suggest">Suggest a
      map</RouterLink> with its BeatSaver code, choose the difficulty and category and it'll show up
      in the Suggested tab, where everyone can see it. Up to 5 open suggestions at a time, and you
      can withdraw them while they're not in the queue yet.
    </p>
    <p>
      From there the ranking team either adds it to the queue or rejects it, and you can always read
      the reason. They're looking for well-built accuracy maps. If you're not sure about yours try
      the Criteria Checker first (also in the hub), it takes a BeatSaver code or a zip and tells you
      if it'd fail the criteria.
    </p>

    <WikiHeading id="following">Comments &amp; Following</WikiHeading>
    <p>
      You can comment on any map in the hub if you're logged in. Following one sends you a
      notification when it's queued, qualified, ranked or rejected, and for new votes and comments
      too. Your own suggestions are followed automatically.
    </p>

    <WikiHeading id="the-vote">The vote</WikiHeading>
    <p>
      Each difficulty is voted separately, since a map can have one great difficulty and the rest be
      filler. The ranking team votes up, down or neutral and it needs 3 more upvotes than downvotes,
      plus the criteria check: another vote, by simple majority, on whether it follows the
      <RouterLink to="/wiki/ranking-criteria">ranking criteria</RouterLink>. Ranking heads can
      override that one.
    </p>
    <p>
      Once it has both it's qualified automatically, and if votes change and it loses either of them
      it goes back to the queue.
    </p>
    <p>
      You can read every vote and its reason in the hub but each voter shows up under a random
      nickname and gets a different one on every map. You may suggest new, funny nicknames in the
      Discord.
    </p>

    <WikiHeading id="complexity">Complexity</WikiHeading>
    <p>
      An algorithm gives the map a starting complexity when it's imported. The team can then vote
      for a higher or lower one, and we take the average of what they suggest.
    </p>

    <WikiHeading id="border-calls">Between Standard and Tech</WikiHeading>
    <p>
      Some maps are right on <RouterLink to="/wiki/categories#the-fine-line">the line between
      both</RouterLink> and a difficulty can only have one category, so the team discusses those
      before they qualify. If there's no agreement the ranking heads decide.
    </p>

    <WikiHeading id="batches">Batches</WikiHeading>
    <p>
      Qualified maps wait for the next batch, which the ranking heads release all at once. Usually
      there's one a month.
    </p>
  </WikiProse>
</template>
