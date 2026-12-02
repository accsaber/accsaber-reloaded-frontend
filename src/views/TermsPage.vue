<script setup lang="ts">
import { usePageMeta } from '@/composables/usePageMeta'
import { CONTACT_EMAIL, CONTACT_MAILTO, KOFI_URL, LEGAL_UPDATED } from '@/utils/constants'
import LegalDocument from './legal/LegalDocument.vue'
import LegalSection from './legal/LegalSection.vue'

usePageMeta({
  title: 'Terms of Service | AccSaber',
  description: 'The rules for using AccSaber.',
})
</script>

<template>
  <LegalDocument title="Terms of Service" :updated="LEGAL_UPDATED">
    <p>
      AccSaber is a hobby project made by one person in Spain and setting a ranked score or logging
      in means you agree to the rules below. If one of them ever hits you in a way that feels wrong,
      the email in the first section gets you an actual human.
    </p>

    <LegalSection id="who-runs-this" title="Who's behind AccSaber">
      <p>
        One person pays the bills and a small volunteer staff does map ranking and moderation.
        There's no company behind it and nobody gets a salary. Legal notices, takedown requests, ban
        appeals and bugs that ate your inventory all go to
        <a :href="CONTACT_MAILTO">{{ CONTACT_EMAIL }}</a
        >.
      </p>
      <p>
        These terms are under Spanish law and anything that ends up in court goes to the Spanish
        courts. You keep every consumer right the law of your own country gives you.
      </p>
    </LegalSection>

    <LegalSection id="your-account" title="Your account">
      <p>
        There's no sign up. Your profile gets made the first time you set a score on a ranked map
        with the name, avatar and country BeatLeader or ScoreSaber reported. You can log in after
        that and linking a Steam, BeatLeader or Discord account is what gets you cosmetics, trading
        and editing your own page.
      </p>
      <p>
        It's one profile per person. If you make a second account to farm items, dodge a ban, bid on
        your own listings or push somebody up a leaderboard, both accounts get taken down. Whatever
        happens under your login counts as yours so if you give your session to a friend you own
        what they do with it. The same goes for an app you've approved, which you can remove under
        Account in <RouterLink to="/settings">Settings</RouterLink>.
      </p>
      <p>
        You have to be at least 14, the age Spanish law sets for looking after your own data. If
        you're younger a parent or guardian has to agree to this for you.
      </p>
    </LegalSection>

    <LegalSection id="fair-play" title="Scores and fair play">
      <p>
        Scores get to AccSaber from BeatLeader, ScoreSaber and the AccSaber plugin. Modified game
        files, spoofed submissions, stitched replays and somebody else playing on your account are
        all cheating here and every one of them ends with the scores gone.
      </p>
      <p>
        We can remove any score, recalculate AP, reset a profile or ban an account and most of the
        time you'll hear exactly why. You won't when explaining the detection would teach the next
        person how to beat it.
      </p>
      <p>
        Reweights, curve changes and category changes will change numbers you'd got used to. That's
        the leaderboard working as intended so it's not something to appeal.
      </p>
    </LegalSection>

    <LegalSection id="what-you-write" title="What you write">
      <p>
        You keep the rights to everything you write here, like bios, display names, campaign names
        and descriptions, map comments, chat messages, trade notes and market listings. Putting it
        on AccSaber gives us permission to store it and show it to other players, including in
        places it's already used like a campaign somebody else is halfway through.
      </p>
      <p>
        Harassment, slurs, sexual content involving minors, threats, doxxing, impersonating another
        player or a staff member and anything illegal in Spain will get removed. So will
        advertising, scam links and listings written to bait somebody into an off-site trade.
      </p>
      <p>Any of that can be removed without warning and repeat offences end in a ban.</p>
    </LegalSection>

    <LegalSection id="items-and-market" title="Items and the market">
      <p>
        Items, essence, crates and everything on the market only exist on AccSaber. They aren't
        property or currency and they aren't worth money. Nothing in your inventory can be cashed
        out, traded for real money or taken off the site. Selling an item or a whole account for
        money outside AccSaber gets everybody involved banned, whichever side of the deal they were
        on and however old the account is.
      </p>
      <p>
        Crates give items by chance and every crate shows what's in its pool before you open one.
      </p>
      <p>
        Items, rarities, drop rates and market prices all change as the site gets tuned. An item you
        own can be adjusted, brought back in a later crate or removed if it's broken or if its art
        has to come down. None of that gets a refund because nothing was bought.
      </p>
    </LegalSection>

    <LegalSection id="supporting" title="Supporting AccSaber">
      <p>
        Servers, the domain, the CDN and the API cost real money every month and
        <a :href="KOFI_URL" target="_blank" rel="noopener noreferrer">Ko-fi</a> is where that money
        comes from. Ko-fi and their payment provider have your card details and AccSaber can't see
        them.
      </p>
      <p>
        Supporter tiers give you cosmetics, a tier badge and your name on the
        <RouterLink to="/credits">Credits</RouterLink> page. They don't change your AP, your rank,
        your crate odds or any ranking decision and the perks of a tier can change while you have
        it.
      </p>
      <p>
        If a donation goes wrong, like a double charge or a tier you never got, email me and I'll
        sort it out. Refunds on the payment itself go through Ko-fi because they're the ones with
        the money.
      </p>
    </LegalSection>

    <LegalSection id="uptime" title="Uptime and data">
      <p>
        The site goes down, the API breaks and a migration eats something now and then because all
        of this gets maintained in the time left after a day job. None of that entitles you to
        compensation.
      </p>
      <p>
        AccSaber can shut down one day and if it does the leaderboards, the inventories and the
        essence go with it. Nothing on the site converts into anything outside it.
      </p>
    </LegalSection>

    <LegalSection id="other-peoples-work" title="Other people's work">
      <p>
        Beat Saber belongs to Beat Games. AccSaber isn't affiliated with them, BeatLeader,
        ScoreSaber or BeatSaver and none of the four endorse this site. Song titles, cover art and
        map data come from BeatSaver and the maps belong to the people who made them.
      </p>
      <p>
        If something of yours is on AccSaber and you want it gone, email
        <a :href="CONTACT_MAILTO">{{ CONTACT_EMAIL }}</a> with a link and enough detail to find it.
        It gets taken down while we work out whether it should've been there.
      </p>
    </LegalSection>

    <LegalSection id="bans-and-leaving" title="Bans and leaving">
      <p>
        You can leave whenever you like. Deleting a profile takes an email for now because Settings
        doesn't have a button for it yet.
      </p>
      <p>
        A ban stops you from logging in, trading and having a place on the leaderboards. Scores the
        leaderboard history depends on can have everything identifying removed instead of being
        deleted so the maps other players competed on stay intact.
      </p>
    </LegalSection>

    <LegalSection id="changes" title="Changes">
      <p>
        These terms change when the site does and the date at the top is the last time that
        happened. If you keep using AccSaber after a change the new version applies to you.
      </p>
    </LegalSection>
  </LegalDocument>
</template>
