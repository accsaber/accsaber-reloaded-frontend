<script setup lang="ts">
import NavbarPopover from '@/components/layout/NavbarPopover.vue'
import { useAuthStore } from '@/stores/auth'
import type { MissionResponse } from '@/types/api/missions'
import type { Tab } from '@/types/display'
import { computed, defineAsyncComponent, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'

const MissionsPanel = defineAsyncComponent(() => import('@/components/domain/MissionsPanel.vue'))
const ClanMissionStack = defineAsyncComponent(() => import('@/components/domain/ClanMissionStack.vue'))

const CLAN_TAB: Tab = { key: 'clan', label: 'Clan' }

const authStore = useAuthStore()
const router = useRouter()

const open = ref(false)
const clanMissions = shallowRef<MissionResponse[] | null>(null)
const clanRows = shallowRef<MissionResponse[]>([])

const clan = computed(() => authStore.userProfile?.clan ?? null)

let clanRequest = 0

async function loadActive(): Promise<MissionResponse[]> {
  const { getMyMissions } = await import('@/api/missions')
  return getMyMissions()
}

async function loadHistory(): Promise<MissionResponse[]> {
  const { getMyCompletedMissions } = await import('@/api/missions')
  return getMyCompletedMissions()
}

async function loadClan(clanId: string) {
  const id = ++clanRequest
  const [{ getClanMissions }, { getMyMissions }] = await Promise.all([import('@/api/clans'), import('@/api/missions')])
  const [page, rows] = await Promise.all([
    getClanMissions(clanId, { current: true }).catch(() => null),
    getMyMissions({ pool: 'clan' }).catch(() => []),
  ])
  if (id !== clanRequest) return
  clanMissions.value = page?.content ?? []
  clanRows.value = rows
}

function openClanMissions() {
  if (!clan.value) return
  open.value = false
  void router.push({ name: 'clan-detail', params: { slugOrId: clan.value.slug }, query: { tab: 'missions' } })
}

watch(() => open.value && clan.value?.id, (clanId) => {
  if (clanId) void loadClan(clanId)
})
</script>

<template>
  <NavbarPopover v-model:open="open" label="Missions">
    <template #trigger>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    </template>

    <MissionsPanel :load-active="loadActive" :load-history="loadHistory" :extra-tab="clan ? CLAN_TAB : undefined"
      self-view hide-event-pool>
      <template #default="{ now }">
        <ClanMissionStack :missions="clanMissions" :own-rows="clanRows" :now="now" @contributors="openClanMissions" />
      </template>
    </MissionsPanel>
  </NavbarPopover>
</template>
