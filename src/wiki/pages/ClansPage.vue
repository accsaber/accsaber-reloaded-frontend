<script setup lang="ts">
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
</script>

<template>
  <WikiProse>
    <p>
      A clan is a group of up to 50 players with one tag that everyone in it gets next to their
      name. Clans level up and do missions together and they can go to war with other clans.
    </p>

    <WikiHeading id="making">Making a clan</WikiHeading>
    <p>
      Making a clan is free but you can't already be in one and the 14 day cooldown counts here too.
      You start as its Founder.
    </p>
    <p>
      Names can be 3 to 32 characters and tags are 2 to 5 letters or numbers (always shown in
      capitals). Both have to be unique. You also pick a tag color and two clan colors and you can
      upload a square icon (animated GIFs work too). The Founder can put a banner on the clan page
      too.
    </p>
    <p>
      You can make it <RouterLink to="/wiki/clan-wars#pacifism">pacifist</RouterLink> or close
      join requests straight from the start.
    </p>

    <WikiHeading id="joining">Joining</WikiHeading>
    <p>
      You can send a clan a request or an Officer can invite you. A clan can turn off requests but
      invites from it still work. You can ask a bunch of clans at once and once you get into one the
      rest get cancelled.
    </p>
    <p>
      The clan needs a free spot for you and it gets more spots as it
      <RouterLink to="/wiki/clan-levels">levels up</RouterLink>.
    </p>
    <p>
      You can take an invite while you're still in another clan and if you accept you leave the old
      one. If you're a Founder you have to give your clan to someone else first, like for many other
      actions.
    </p>

    <WikiHeading id="cooldown">The cooldown</WikiHeading>
    <p>
      After joining a clan you have to wait 14 days before you can join another one. Leaving doesn't
      reset the timer and neither does getting kicked.
    </p>
    <p>If your clan gets disbanded and you weren't the one who did it there's no wait.</p>

    <WikiHeading id="leaving">Leaving</WikiHeading>
    <p>
      You can leave whenever you want. If you're the Founder you'll have to give the clan to someone
      else before leaving. If the Founder is the last one left, leaving disbands the clan.
    </p>

    <WikiHeading id="disbanding">Disbanding</WikiHeading>
    <p>
      Only the Founder can disband the clan and everyone else can join a new one right away. The
      Founder still has to wait their 14 days, unless they were the only one in the clan or staff
      disbanded it. Alliances end and any open wars are lost.
    </p>
  </WikiProse>
</template>
