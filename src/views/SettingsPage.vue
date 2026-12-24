<script setup lang="ts">
import '@/assets/styles/settings.css'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import PageHeaderBleed from '@/components/common/PageHeaderBleed.vue'
import PseudoLoginModal from '@/components/domain/PseudoLoginModal.vue'
import { useAppearance } from '@/composables/useAppearance'
import { usePageMeta } from '@/composables/usePageMeta'
import { useQueryParams } from '@/composables/useQueryParams'
import { useSyncSetting } from '@/composables/useSyncSetting'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import type {
  AppearanceSettings,
  ClanSettings,
  PrivacySettings,
  ReplayService,
  ScoreRowField,
} from '@/types/api/settings'
import { REPLAY_SERVICE_OPTIONS } from '@/utils/replay'
import { isRankingSubdomain } from '@/utils/subdomain'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import AuthorizedAppsSection from './settings/AuthorizedAppsSection.vue'
import BlockedUsersSection from './settings/BlockedUsersSection.vue'
import ConnectionsSection from './settings/ConnectionsSection.vue'
import NotificationSettingsSection from './settings/NotificationSettingsSection.vue'
import RedeemCodeSection from './settings/RedeemCodeSection.vue'
import ScoreFieldEditor from './settings/ScoreFieldEditor.vue'
import SettingsPicker from './settings/SettingsPicker.vue'
import ThemeCatalog from './settings/ThemeCatalog.vue'

usePageMeta({
  title: 'Settings | AccSaber',
  description: 'Manage appearance, account, and linked accounts.',
})

type SectionKey = 'appearance' | 'notifications' | 'privacy' | 'clans' | 'redeem' | 'account'

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { queryRef } = useQueryParams()

const VISIBILITY_OPTIONS = [
  { value: 'public' as const, label: 'Public', description: 'Anyone can see this list and count.' },
  { value: 'followers_only' as const, label: 'Followers only', description: 'Only people who follow you.' },
  { value: 'private' as const, label: 'Private', description: 'Only you.' },
]

const PLAYS_VISIBILITY_OPTIONS = VISIBILITY_OPTIONS.map((option) =>
  option.value === 'public' ? { ...option, description: 'Anyone can see your quits, restarts and fails.' } : option,
)

const ON_OFF_OPTIONS = [
  { value: true, label: 'On' },
  { value: false, label: 'Off' },
]

const PRIVACY_CONTROLS = [
  { key: 'privacy.followingVisibility' as const, title: 'Following list', options: VISIBILITY_OPTIONS },
  { key: 'privacy.rivalsVisibility' as const, title: 'Rivals list', options: VISIBILITY_OPTIONS },
  { key: 'privacy.playsVisibility' as const, title: 'Unfinished plays', options: PLAYS_VISIBILITY_OPTIONS },
  { key: 'privacy.showOnlineStatus' as const, title: 'Show online status', options: ON_OFF_OPTIONS },
]

const isLoggedIn = computed(() => authStore.isLoggedIn)
const canAccessAccount = computed(() => isLoggedIn.value || (isRankingSubdomain && authStore.isStaffAuthorized))

const sections = computed(() => [
  { key: 'appearance' as const, label: 'Appearance', requiresLogin: false },
  { key: 'notifications' as const, label: 'Notifications', requiresLogin: !isLoggedIn.value },
  { key: 'privacy' as const, label: 'Privacy', requiresLogin: !isLoggedIn.value },
  { key: 'clans' as const, label: 'Clans', requiresLogin: !isLoggedIn.value },
  { key: 'redeem' as const, label: 'Redeem Code', requiresLogin: !isLoggedIn.value },
  { key: 'account' as const, label: 'Account', requiresLogin: !canAccessAccount.value },
])

const sectionParam = queryRef<SectionKey>('section')
const activeIndex = computed(() => sections.value.findIndex((section) => section.key === activeSection.value))

const activeSection = computed<SectionKey>(() => {
  const found = sections.value.find((s) => s.key === sectionParam.value)
  return found && !found.requiresLogin ? found.key : 'appearance'
})

const logoutConfirm = ref(false)
const loginModalOpen = ref(false)

const nameSync = reactive(useSyncSetting('sync.name'))
const avatarSync = reactive(useSyncSetting('sync.avatar'))

function fetchSyncSettings() {
  if (!isLoggedIn.value || activeSection.value !== 'account') return
  nameSync.fetch()
  avatarSync.fetch()
}

async function confirmLogout() {
  logoutConfirm.value = false
  if (isRankingSubdomain) {
    await Promise.all([authStore.staffLogout(), authStore.logout()])
  } else {
    await authStore.logout()
  }
  sectionParam.value = ''
}

function selectSection(section: { key: SectionKey; requiresLogin: boolean }) {
  if (section.requiresLogin && !isLoggedIn.value) {
    loginModalOpen.value = true
    return
  }
  sectionParam.value = section.key === 'appearance' ? '' : section.key
}

async function setPrivacy<K extends keyof PrivacySettings>(key: K, value: PrivacySettings[K]) {
  if (settingsStore.privacy[key] === value || settingsStore.privacySaving) return
  await settingsStore.updatePrivacy(key, value)
}

const {
  primaryReplayService,
  complexityNumberStyle,
  complexityBar,
  scoreRowFields,
  hideReloadedProfileFeatures,
  showStatisticsChart,
  clanChatBubble,
  animateItemsOnMobile,
} = useAppearance()

const rawFallbackReplayService = computed(() => settingsStore.appearance['appearance.fallbackReplayService'])

const fallbackReplayOptions = computed(() => [
  { value: '' as const, label: 'None' },
  ...REPLAY_SERVICE_OPTIONS.filter((o) => o.value !== primaryReplayService.value),
])

const appearanceCards = computed(() => [
  {
    title: 'Complexity',
    rows: [
      {
        key: 'appearance.complexityNumberStyle' as const,
        title: 'Number style',
        value: complexityNumberStyle.value,
        options: [
          { value: 'colored' as const, label: 'Colored', description: 'Tint the number by complexity tier.' },
          { value: 'plain' as const, label: 'Plain', description: 'Render the number in body text.' },
        ],
      },
      { key: 'appearance.complexityBar' as const, title: 'Complexity bar', value: complexityBar.value, options: ON_OFF_OPTIONS },
    ],
  },
  {
    title: 'Profiles',
    rows: [
      { key: 'appearance.hideReloadedProfileFeatures' as const, title: 'Hide profile extras', value: hideReloadedProfileFeatures.value, options: ON_OFF_OPTIONS },
      { key: 'appearance.showStatisticsChart' as const, title: 'Statistics chart on profile', value: showStatisticsChart.value, options: ON_OFF_OPTIONS },
    ],
  },
  {
    title: 'Performance',
    rows: [
      { key: 'appearance.animateItemsOnMobile' as const, title: 'Animate items on mobile', value: animateItemsOnMobile.value, options: ON_OFF_OPTIONS },
    ],
  },
])

async function setAppearance<K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) {
  if (!isLoggedIn.value) {
    loginModalOpen.value = true
    return
  }
  if (settingsStore.appearance[key] === value || settingsStore.appearanceSaving) return
  await settingsStore.updateAppearance(key, value)
}

async function setClanSetting<K extends keyof ClanSettings>(key: K, value: ClanSettings[K]) {
  if (settingsStore.clans[key] === value || settingsStore.clansSaving) return
  await settingsStore.updateClans(key, value)
}

async function setReplayService(value: ReplayService) {
  if (rawFallbackReplayService.value === value) {
    await setAppearance('appearance.fallbackReplayService', null)
  }
  await setAppearance('appearance.primaryReplayService', value)
}

onMounted(() => {
  if (isLoggedIn.value && !settingsStore.privacyLoaded) void settingsStore.fetchPrivacy()
})

watch(() => authStore.userId, () => {
  if (!isLoggedIn.value) return
  if (!settingsStore.appearanceLoaded) void settingsStore.fetchAppearance()
  if (!settingsStore.clansLoaded) void settingsStore.fetchClans()
}, { immediate: true })

watch([activeSection, () => authStore.userId], fetchSyncSettings, { immediate: true })
</script>

<template>
  <div class="settings" :style="{ '--page-accent': 'var(--accent-overall)' }">
    <PageHeaderBleed title="Settings" />

    <div class="settings__layout">
      <nav class="settings__nav" aria-label="Settings sections">
        <span class="settings__nav-indicator" :style="{ '--active-index': activeIndex }" aria-hidden="true" />
        <button v-for="section in sections" :key="section.key" type="button" class="settings__nav-btn" :class="{
          'settings__nav-btn--active': activeSection === section.key,
          'settings__nav-btn--locked': section.requiresLogin,
        }" @click="selectSection(section)">
          <span class="settings__nav-label">{{ section.label }}</span>
          <svg v-if="section.requiresLogin" class="settings__nav-lock" width="14" height="14" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-label="Locked">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </button>
      </nav>

      <main :key="activeSection" class="settings__main stagger">
        <template v-if="activeSection === 'appearance'">
          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Theme</h2>
            </header>
            <ThemeCatalog />
          </section>

          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Replay service</h2>
            </header>

            <div class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Primary replay service</span>
              </div>
              <SettingsPicker :model-value="primaryReplayService" :options="REPLAY_SERVICE_OPTIONS"
                ariaLabel="Primary replay service" :disabled="settingsStore.appearanceSaving"
                @update:model-value="(v) => setReplayService(v as ReplayService)" />
            </div>

            <div class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Fallback replay service</span>
              </div>
              <SettingsPicker :model-value="rawFallbackReplayService ?? ''" :options="fallbackReplayOptions"
                ariaLabel="Fallback replay service" :disabled="settingsStore.appearanceSaving"
                @update:model-value="(v) => setAppearance('appearance.fallbackReplayService', v === '' ? null : v as ReplayService)" />
            </div>

            <p v-if="settingsStore.appearanceError" class="settings-card__error">
              {{ settingsStore.appearanceError }}
            </p>
          </section>

          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Score rows</h2>
            </header>

            <ScoreFieldEditor :model-value="scoreRowFields" :disabled="settingsStore.appearanceSaving"
              @update:model-value="(v: ScoreRowField[]) => setAppearance('appearance.scoreRowFields', v)" />
          </section>

          <section v-for="card in appearanceCards" :key="card.title" class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">{{ card.title }}</h2>
            </header>

            <div v-for="row in card.rows" :key="row.key" class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">{{ row.title }}</span>
              </div>
              <SettingsPicker :model-value="row.value" :options="row.options" :ariaLabel="row.title"
                :disabled="settingsStore.appearanceSaving"
                @update:model-value="(v) => setAppearance(row.key, v as never)" />
            </div>
          </section>

          <section v-if="!canAccessAccount" class="settings-card settings-card--gated">
            <header class="settings-card__header">
              <h2 class="settings-card__title">More options locked</h2>
            </header>
            <BaseButton variant="primary" @click="loginModalOpen = true">Log in</BaseButton>
          </section>
        </template>

        <template v-else-if="activeSection === 'notifications' && isLoggedIn">
          <NotificationSettingsSection />
        </template>

        <template v-else-if="activeSection === 'privacy' && isLoggedIn">
          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Privacy</h2>
            </header>

            <div v-for="control in PRIVACY_CONTROLS" :key="control.key" class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">{{ control.title }}</span>
              </div>
              <SettingsPicker :model-value="settingsStore.privacy[control.key]" :options="control.options"
                :ariaLabel="control.title" :disabled="settingsStore.privacySaving"
                @update:model-value="(v) => setPrivacy(control.key, v as never)" />
            </div>

            <p v-if="settingsStore.privacyError" class="settings-card__error">
              {{ settingsStore.privacyError }}
            </p>
          </section>

          <BlockedUsersSection />
        </template>

        <template v-else-if="activeSection === 'clans' && isLoggedIn">
          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Clans</h2>
            </header>

            <div class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Participate in clan wars</span>
              </div>
              <SettingsPicker :model-value="settingsStore.clans['clans.warParticipation']" :options="ON_OFF_OPTIONS"
                ariaLabel="Participate in clan wars" :disabled="settingsStore.clansSaving"
                @update:model-value="(v) => setClanSetting('clans.warParticipation', v as boolean)" />
            </div>

            <div class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Clan chat bubble</span>
              </div>
              <SettingsPicker :model-value="clanChatBubble" :options="ON_OFF_OPTIONS"
                ariaLabel="Clan chat bubble" :disabled="settingsStore.appearanceSaving"
                @update:model-value="(v) => setAppearance('appearance.clanChatBubble', v as boolean)" />
            </div>

            <p v-if="settingsStore.clansError" class="settings-card__error">{{ settingsStore.clansError }}</p>
            <p v-if="settingsStore.appearanceError" class="settings-card__error">{{ settingsStore.appearanceError }}</p>
          </section>
        </template>

        <template v-else-if="activeSection === 'redeem' && isLoggedIn">
          <RedeemCodeSection />
        </template>

        <template v-else-if="activeSection === 'account' && canAccessAccount">
          <section class="settings-card">
            <header class="settings-card__header">
              <h2 class="settings-card__title">Account</h2>
            </header>

            <div v-if="isLoggedIn" class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Sync display name from BeatLeader / ScoreSaber</span>
                <span v-if="nameSync.resyncQueued" class="settings-row__notice">
                  Will resync on the next refresh.
                </span>
              </div>
              <SettingsPicker :model-value="nameSync.enabled" :options="ON_OFF_OPTIONS" ariaLabel="Name sync"
                :disabled="nameSync.saving || nameSync.enabled === null"
                @update:model-value="(v) => nameSync.set(v as boolean)" />
            </div>

            <div v-if="isLoggedIn" class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Sync avatar from BeatLeader / ScoreSaber</span>
                <span v-if="avatarSync.resyncQueued" class="settings-row__notice">
                  Will resync on the next refresh.
                </span>
              </div>
              <SettingsPicker :model-value="avatarSync.enabled" :options="ON_OFF_OPTIONS" ariaLabel="Avatar sync"
                :disabled="avatarSync.saving || avatarSync.enabled === null"
                @update:model-value="(v) => avatarSync.set(v as boolean)" />
            </div>
          </section>

          <ConnectionsSection v-if="isLoggedIn && authStore.authMe" :me="authStore.authMe" />

          <AuthorizedAppsSection v-if="isLoggedIn" />

          <section class="settings-card">
            <div class="settings-row">
              <div class="settings-row__label">
                <span class="settings-row__title">Log out</span>
              </div>
              <BaseButton variant="destructive" @click="logoutConfirm = true">Log out</BaseButton>
            </div>
          </section>
        </template>
      </main>
    </div>

    <BaseModal :open="logoutConfirm" title="Log out" max-width="340px" @close="logoutConfirm = false">
      <p class="settings__confirm-msg">Are you sure you want to log out?</p>
      <template #footer>
        <div class="settings__confirm-actions">
          <BaseButton @click="logoutConfirm = false">Cancel</BaseButton>
          <BaseButton variant="destructive" @click="confirmLogout">Log out</BaseButton>
        </div>
      </template>
    </BaseModal>

    <PseudoLoginModal :open="loginModalOpen" @close="loginModalOpen = false" />
  </div>
</template>

<style scoped>
.settings {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  max-width: 1080px;
  margin: 0 auto;
  width: 100%;
}

.settings__layout {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: var(--space-xl);
  align-items: start;
}

.settings__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  position: sticky;
  top: calc(var(--navbar-height) + var(--space-md));
}

.settings__nav-indicator {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 40px;
  background: var(--bg-surface);
  border-radius: var(--radius-btn);
  transform: translateY(calc(var(--active-index) * (40px + var(--space-xs))));
  transition: transform var(--dur-enter) var(--ease-in-out);
}

.settings__nav-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  height: 40px;
  padding: 0 var(--space-md);
  background: transparent;
  border: none;
  border-radius: var(--radius-btn);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: var(--text-body);
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: color var(--dur-fast) var(--ease-out), background var(--dur-fast) var(--ease-out);
}

.settings__nav-btn:hover {
  color: var(--text-primary);
  background: var(--bg-elevated);
}

.settings__nav-btn--active {
  color: var(--page-accent);
}

.settings__nav-lock {
  flex-shrink: 0;
}

.settings__main > :nth-child(2) { --i: 1; }
.settings__main > :nth-child(3) { --i: 2; }
.settings__main > :nth-child(4) { --i: 3; }
.settings__main > :nth-child(n + 5) { --i: 4; }

.settings__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  min-width: 0;
}

.settings-card--gated {
  background: color-mix(in srgb, var(--page-accent) 4%, var(--bg-surface));
  align-items: flex-start;
}

.settings__confirm-msg {
  color: var(--text-secondary);
  font-size: var(--text-body);
  margin: 0 0 var(--space-md);
  line-height: 1.5;
}

.settings__confirm-actions {
  display: flex;
  gap: var(--space-sm);
  justify-content: flex-end;
}

@media (max-width: 767px) {
  .settings__layout {
    grid-template-columns: 1fr;
    gap: var(--space-md);
  }

  .settings__nav {
    position: static;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .settings__nav-indicator {
    display: none;
  }

  .settings__nav-btn {
    flex-shrink: 0;
    width: auto;
  }

  .settings__nav-btn--active {
    background: var(--bg-surface);
  }
}
</style>
