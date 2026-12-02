<script setup lang="ts">
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { useAuthStore } from '@/stores/auth'
import type { NotificationSettings } from '@/types/api/settings'
import { computed, onMounted, ref } from 'vue'
import SettingsPicker from './SettingsPicker.vue'

const CONTROLS: { key: string; title: string; discord?: string[] }[] = [
  { key: 'notifications.tradeOffer', title: 'New trade offers', discord: ['trade_offer'] },
  {
    key: 'notifications.tradeResolved',
    title: 'Trade offers accepted or declined',
    discord: ['trade_accepted', 'trade_declined'],
  },
  { key: 'notifications.marketSold', title: 'Your market item sells', discord: ['market_sold'] },
  { key: 'notifications.marketBid', title: 'Someone bids on your listing', discord: ['market_bid'] },
  { key: 'notifications.marketOutbid', title: 'You get outbid on a listing', discord: ['market_outbid'] },
  { key: 'notifications.marketWon', title: 'You win a listing', discord: ['market_won'] },
  { key: 'notifications.itemEarned', title: 'You receive a new item', discord: ['item_earned'] },
  { key: 'notifications.clanMembership', title: 'Clan membership', discord: ['clan_membership'] },
  { key: 'notifications.clanAlliance', title: 'Clan alliances and rivals', discord: ['clan_alliance'] },
  { key: 'notifications.clanWar', title: 'Clan wars', discord: ['clan_war'] },
  { key: 'notifications.campaignInvite', title: 'Campaign invites', discord: ['campaign_invite'] },
  { key: 'notifications.mapFollowed', title: 'Maps you follow in the Ranking Hub', discord: ['map_followed'] },
  { key: 'notifications.server', title: 'Server announcements' },
]

const NOTIFICATION_DEFAULTS = {
  ...Object.fromEntries(CONTROLS.map((control) => [control.key, true])),
  'notifications.discord': [] as string[],
} as unknown as NotificationSettings

const ON_OFF_OPTIONS = [
  { value: true, label: 'On' },
  { value: false, label: 'Off' },
]

const auth = useAuthStore()
const hasDiscord = computed(() => !!auth.authMe?.connections.some((c) => c.provider === 'discord'))

const settings = ref<NotificationSettings | null>(null)
const saving = ref(false)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const { getMySettingsGroup } = await import('@/api/settings')
    const res = await getMySettingsGroup<NotificationSettings>('notifications')
    settings.value = { ...NOTIFICATION_DEFAULTS, ...res }
  } catch {
    error.value = "Couldn't load notification settings."
  }
})

async function save(change: Partial<NotificationSettings>) {
  const current = settings.value
  if (!current || saving.value) return
  settings.value = { ...current, ...change }
  saving.value = true
  error.value = null
  try {
    const { patchMySettingsGroup } = await import('@/api/settings')
    const fresh = await patchMySettingsGroup<NotificationSettings>('notifications', change)
    settings.value = { ...NOTIFICATION_DEFAULTS, ...fresh }
  } catch {
    settings.value = current
    error.value = "Couldn't save notification setting."
  } finally {
    saving.value = false
  }
}

function setToggle(key: string, value: boolean) {
  if (settings.value?.[key] !== value) void save({ [key]: value })
}

function onDiscord(types: string[]): boolean {
  const sent = settings.value?.['notifications.discord'] ?? []
  return types.every((type) => sent.includes(type))
}

function setDiscord(types: string[], value: boolean) {
  const rest = (settings.value?.['notifications.discord'] ?? []).filter((type) => !types.includes(type))
  void save({ 'notifications.discord': value ? [...rest, ...types] : rest })
}
</script>

<template>
  <section class="settings-card">
    <header class="settings-card__header">
      <h2 class="settings-card__title">Notifications</h2>
    </header>

    <template v-if="settings === null && !error">
      <div v-for="i in CONTROLS.length" :key="i" class="settings-card__skeleton">
        <SkeletonLoader variant="text" :lines="2" />
      </div>
    </template>

    <template v-else-if="settings !== null">
      <div v-if="hasDiscord" class="notify-row notify-row--discord notify-row--head" aria-hidden="true">
        <span class="field-label notify-row__discord">Discord</span>
      </div>
      <div v-for="control in CONTROLS" :key="control.key" class="notify-row" :class="{ 'notify-row--discord': hasDiscord }">
        <span class="settings-row__title">{{ control.title }}</span>
        <SettingsPicker :model-value="settings[control.key] as boolean" :options="ON_OFF_OPTIONS"
          :aria-label="control.title" :disabled="saving"
          @update:model-value="(v) => setToggle(control.key, v as boolean)" />
        <BaseSwitch v-if="hasDiscord && control.discord" class="notify-row__discord"
          :model-value="onDiscord(control.discord)" :disabled="saving || !settings[control.key]"
          :aria-label="`${control.title} on Discord`"
          @update:model-value="(v) => setDiscord(control.discord!, v)">
          <span class="notify-row__discord-label">Discord</span>
        </BaseSwitch>
      </div>
      <p v-if="!hasDiscord" class="caption">
        <RouterLink class="notify-link" :to="{ name: 'settings', query: { section: 'account' } }">Link Discord</RouterLink>
        to get these as direct messages
      </p>
    </template>

    <p v-if="error" class="settings-card__error">{{ error }}</p>

  </section>
</template>

<style scoped>
.settings-card__skeleton {
  padding: var(--space-sm) 0;
}

.notify-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-sm) var(--space-md);
  min-height: 40px;
}

.notify-row--discord {
  grid-template-columns: minmax(0, 1fr) auto 64px;
}

.notify-row--head {
  min-height: 0;
}

.notify-row__discord {
  grid-column: 3;
  justify-self: center;
  justify-content: center;
}

.notify-row__discord-label {
  display: none;
}

.notify-link {
  color: var(--page-accent, var(--accent));
}

@media (max-width: 767px) {
  .notify-row--head {
    display: none;
  }

  .notify-row > .settings-row__title {
    grid-column: 1 / -1;
  }

  .notify-row--discord {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .notify-row__discord {
    grid-column: auto;
  }

  .notify-row__discord-label {
    display: inline;
    font-size: var(--text-caption);
    color: var(--text-secondary);
  }
}
</style>
