<script setup lang="ts">
import { usePageMeta } from '@/composables/usePageMeta'
import { CONTACT_EMAIL, CONTACT_MAILTO, LEGAL_UPDATED } from '@/utils/constants'
import LegalDocument from './legal/LegalDocument.vue'
import LegalSection from './legal/LegalSection.vue'

usePageMeta({
  title: 'Privacy Policy | AccSaber',
  description: 'What AccSaber stores about you and what you can do about it.',
})

interface StoredData {
  label: string
  detail: string
}

const STORED: StoredData[] = [
  {
    label: 'Your profile',
    detail:
      "An AccSaber id, your display name and every name you've used before, an avatar, a country, a bio, your XP, level, essence and rankings and the date the profile was made.",
  },
  {
    label: 'Your scores',
    detail:
      'Score, accuracy, AP, rank, misses, bad cuts, wall hits, bomb hits, pauses, max combo, play count, the headset you played on, when you set it and the BeatLeader or ScoreSaber id it came with.',
  },
  {
    label: 'Your logins',
    detail:
      'Which provider you used, the user id, username and avatar that provider gave us, when you linked it and a refresh token per session with the time it was last used.',
  },
  {
    label: 'Donations',
    detail:
      'Ko-fi tells AccSaber the name, email address and amount on a donation so it can be matched to your account.',
  },
  {
    label: 'Things you write',
    detail:
      'Bios, campaign names and descriptions, map comments, clan and campaign chat messages with the files you attach, market listings and trade notes.',
  },
  {
    label: 'Requests',
    detail:
      'The web server keeps ordinary request logs with your IP address and the browser you used and they get used for debugging and tracking down abuse.',
  },
]
</script>

<template>
  <LegalDocument title="Privacy Policy" :updated="LEGAL_UPDATED">
    <p>
      Almost nobody on AccSaber signed up for it because your profile gets made the first time a
      ranked score of yours reaches the site and the name, avatar and country on it come from
      BeatLeader or ScoreSaber with the score.
    </p>

    <LegalSection id="who-holds-it" title="Who has your data">
      <p>
        Everything AccSaber stores is on servers rented by one person in Spain and under the GDPR
        that person is the data controller. There's no company or data protection officer and nobody
        else processes any of it for them. Every request in this policy goes to
        <a :href="CONTACT_MAILTO">{{ CONTACT_EMAIL }}</a> and the person who made the site reads it.
      </p>
    </LegalSection>

    <LegalSection id="what-is-stored" title="What's stored">
      <dl class="legal-facts">
        <div v-for="row in STORED" :key="row.label" class="legal-facts__row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.detail }}</dd>
        </div>
      </dl>
      <p>
        AccSaber has no password of yours because the site doesn't use passwords and your email is
        only here if you've donated.
      </p>
    </LegalSection>

    <LegalSection id="what-is-public" title="What everyone can see">
      <p>
        Profiles are public and so is nearly everything on them. Anybody can read your name, avatar,
        country, level, scores, items, milestones and bio whether they're logged in or not. The
        public API gives the same data to anyone who asks without a key or a login so you can't find
        out who asked. Ranking staff and admins also see moderation history and the accounts you've
        linked.
      </p>
      <p>
        Comments you post on a map are public too. Clan chat can only be read by the members of that
        clan and by admins and a campaign's chat can only be read by its owner and collaborators.
      </p>
      <p>
        You can hide your following list and your rivals list in
        <RouterLink to="/settings">Settings</RouterLink> and each one can be public, followers only
        or nobody.
      </p>
    </LegalSection>

    <LegalSection id="lawful-basis" title="Why we're allowed to keep it">
      <p>
        Your scores, your profile and the leaderboards are kept under legitimate interest. AccSaber
        exists to rank plays that were already public on BeatLeader and ScoreSaber and a leaderboard
        can't work if the people on it are missing.
      </p>
      <p>
        Logging in, cosmetics, trading, the market and notifications are the service you asked for
        when you logged in and used them.
      </p>
      <p>
        Donation records stay for as long as Spanish accounting law says they have to and that's
        longer than anything else here.
      </p>
    </LegalSection>

    <LegalSection id="who-else" title="Who else sees it">
      <p>
        Nothing here is sold, there's no advertising on the site and AccSaber doesn't use analytics
        or any third-party script that counts what you click.
      </p>
      <p>
        The server host and the CDN pass the data along so pages load and some of those servers are
        outside the EU. Ko-fi takes the payment and sends back the name, email and amount on the
        donation. Discord, Steam and BeatLeader get told you're linking an account and they send
        back your id, username and avatar.
      </p>
      <p>
        A clan or campaign chat can be relayed to a Discord server. The chat says Relayed to Discord
        while that's on and every message posted there gets copied to that server, where Discord's
        own rules apply to it.
      </p>
    </LegalSection>

    <LegalSection id="apps" title="Apps you give access to">
      <p>
        Other people can build apps for AccSaber and an app only gets into your account after you
        approve it on a screen that lists what it's asking for. Depending on what you approve it can
        see who you are, change your profile, read your settings, missions and notifications,
        follow, rival and block for you, comment on maps as you and read or post in your clan and
        campaign chats.
      </p>
      <p>
        Every app you've approved is listed under Account in
        <RouterLink to="/settings">Settings</RouterLink> and removing one signs it out and ends its
        access. Whatever it already read is with the person who made the app so only approve apps
        you trust.
      </p>
    </LegalSection>

    <LegalSection id="how-long" title="How long it stays">
      <p>
        Profiles and scores stay for as long as AccSaber is up because the leaderboard history needs
        all of them. Sessions expire by themselves and logging out ends that refresh token right
        away. Request logs get deleted after a short time but donation records stay for as long as
        the accounting rules say.
      </p>
    </LegalSection>

    <LegalSection id="your-rights" title="Your rights">
      <p>
        You can ask for a copy of everything we have about you, get anything wrong in it fixed, have
        it deleted, get it in a machine-readable file to take somewhere else or object to us having
        it at all. Objecting to the leaderboard takes your profile down with it.
      </p>
      <p>
        All of those start with an email to
        <a :href="CONTACT_MAILTO">{{ CONTACT_EMAIL }}</a> and the law gives us one month to answer.
      </p>
      <p>
        Scores that other players competed against can have everything identifying removed instead
        of being deleted so the leaderboard history stays complete without you in it.
      </p>
      <p>
        If you're not happy with the answer you can take it to the Agencia Española de Protección de
        Datos at
        <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">aepd.es</a>.
      </p>
    </LegalSection>

    <LegalSection id="cookies" title="Cookies">
      <p>
        AccSaber only sets the cookies it needs to keep you logged in. There are four of them for
        your session tokens and your user id and they last a year unless you log out. Your theme,
        your layout and a staff login are saved in your browser's own storage. None of it is shared
        with anyone or follows you to other sites and that's why there's no cookie banner.
      </p>
    </LegalSection>

    <LegalSection id="age" title="Age">
      <p>
        Spanish law says you can look after your own data from 14 and AccSaber follows that. If
        you're younger a parent or guardian has to agree to this for you and an account without that
        gets taken down.
      </p>
    </LegalSection>

    <LegalSection id="changes" title="Changes">
      <p>
        This policy changes when the site does and the date at the top is the last time that
        happened. Anything that changes how your data gets used will be here first.
      </p>
    </LegalSection>
  </LegalDocument>
</template>
