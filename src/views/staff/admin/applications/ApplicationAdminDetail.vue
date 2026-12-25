<script setup lang="ts">
import { parseApiError } from '@/api/client'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import DataTable from '@/components/common/DataTable.vue'
import IconButton from '@/components/common/IconButton.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import CodeChecks from '@/components/domain/CodeChecks.vue'
import UserChip from '@/components/domain/UserChip.vue'
import WebhookList from '@/components/domain/WebhookList.vue'
import { useConfirmAction } from '@/composables/useConfirmAction'
import { useWebhooks } from '@/composables/useWebhooks'
import type {
  AdminApplicationResponse,
  ApplicationResponse,
  AuthorizedPlayerResponse,
  GrantScope,
  StaffScope,
  WebhookResponse,
} from '@/types/api/applications'
import type { TableColumn } from '@/types/display'
import { EDITABLE_STAFF_SCOPES, scopeLabels, STAFF_SCOPE_LABELS } from '@/utils/applications'
import { formatShortDate } from '@/utils/formatters'
import { computed, ref, watch } from 'vue'

const api = () => import('@/api/admin/applications')

const PLAYERS_SIZE = 20
const SCOPE_OPTIONS = EDITABLE_STAFF_SCOPES.map((value) => ({ value, hint: STAFF_SCOPE_LABELS[value] }))
const PLAYER_COLUMNS: TableColumn[] = [
  { key: 'player', label: 'Player', primary: true },
  { key: 'scopes', label: 'Access', flex: true, format: (v) => scopeLabels(v as GrantScope[]) },
  { key: 'authorizedAt', label: 'Since', width: '130px', format: (v) => formatShortDate(v as string) },
]

const props = defineProps<{ applicationId: string }>()
const emit = defineEmits<{ back: [] }>()

const row = ref<AdminApplicationResponse | null>(null)
const players = ref<AuthorizedPlayerResponse[]>([])
const playersPage = ref(1)
const playersPages = ref(0)
const playersLoading = ref(true)
const playersError = ref<string | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const saveError = ref<string | null>(null)
const reason = ref('')
const { confirmModal, ask } = useConfirmAction()
const { webhooks, webhooksError, clearWebhooks, loadWebhooks } = useWebhooks(
  () => props.applicationId,
  async (id) => (await api()).getAdminWebhooks(id),
)

const application = computed(() => row.value?.application ?? null)
const scopes = computed(() =>
  (application.value?.scopes ?? []).filter((scope) => EDITABLE_STAFF_SCOPES.includes(scope)),
)
const playerRows = computed<Record<string, unknown>[]>(() =>
  players.value.map((entry) => ({ ...entry, id: entry.player.id })),
)

function playerOf(entry: Record<string, unknown>): AuthorizedPlayerResponse['player'] {
  return entry.player as AuthorizedPlayerResponse['player']
}

function show(next: ApplicationResponse) {
  if (row.value?.application.id === next.id) row.value = { ...row.value, application: next }
}

async function load(id: string) {
  loading.value = true
  error.value = null
  try {
    const { getAdminApplication } = await api()
    const [found] = await Promise.all([getAdminApplication(id), loadWebhooks(id)])
    if (props.applicationId !== id) return
    row.value = found
  } catch (err) {
    if (props.applicationId === id) error.value = parseApiError(err, 'Could not load the application').message
  } finally {
    if (props.applicationId === id) loading.value = false
  }
}

async function loadPlayers() {
  const id = props.applicationId
  const page = playersPage.value
  const current = () => props.applicationId === id && playersPage.value === page
  playersLoading.value = true
  playersError.value = null
  try {
    const { getAdminAuthorizations } = await api()
    const res = await getAdminAuthorizations(id, { page: page - 1, size: PLAYERS_SIZE })
    if (!current()) return
    players.value = res.content
    playersPages.value = res.totalPages
  } catch (err) {
    if (!current()) return
    players.value = []
    playersError.value = parseApiError(err, "Couldn't load the players").message
  } finally {
    if (current()) playersLoading.value = false
  }
}

async function saveScopes(picked: string[]) {
  const before = application.value
  if (!before) return
  saveError.value = null
  show({ ...before, scopes: picked as StaffScope[] })
  try {
    const { setApplicationScopes } = await api()
    show(await setApplicationScopes(before.id, picked as StaffScope[]))
  } catch (err) {
    show(before)
    saveError.value = parseApiError(err, 'Could not change the scopes').message
  }
}

async function setActive(active: boolean) {
  const { setApplicationSuspended } = await api()
  show(await setApplicationSuspended(props.applicationId, active, reason.value.trim() || undefined))
  clearWebhooks()
}

function toggleActive(active: boolean) {
  const name = application.value?.name
  reason.value = ''
  ask({
    title: active ? `Turn ${name} back on` : `Turn off ${name}`,
    message: active
      ? 'The owner can use it again.'
      : 'Every player is signed out of it, its webhooks are deleted and the owner cannot turn it back on.',
    confirmLabel: active ? 'Turn on' : 'Turn off',
    destructive: !active,
    run: () => setActive(active),
  })
}

async function loadDeliveries(webhookId: string) {
  return (await api()).getAdminWebhookDeliveries(props.applicationId, webhookId)
}

async function removeWebhook(webhook: WebhookResponse) {
  await (await api()).deleteAdminWebhook(props.applicationId, webhook.id)
}

watch(
  () => props.applicationId,
  (id) => {
    playersPage.value = 1
    void load(id)
    void loadPlayers()
  },
  { immediate: true },
)
watch(playersPage, loadPlayers)
</script>

<template>
  <div class="app-detail">
    <IconButton icon="back" label="Back to applications" @click="emit('back')" />

    <template v-if="loading">
      <SkeletonLoader height="232px" />
      <SkeletonLoader height="110px" />
      <SkeletonLoader height="240px" />
    </template>

    <p v-else-if="error || !application || !row" class="error-text" role="alert">{{ error }}</p>

    <template v-else>
      <section class="surface-card app-detail__card">
        <div class="app-detail__head">
          <ApplicationMark :id="application.id" :icon-url="application.iconUrl" />
          <div class="app-detail__title">
            <h1>{{ application.name }}</h1>
            <p v-if="application.description" class="app-detail__text">{{ application.description }}</p>
          </div>
        </div>
        <p class="app-detail__owner">
          <span>Made by</span>
          <UserChip :user="application.owner" size="sm" link />
          <span>on {{ formatShortDate(application.createdAt) }}</span>
        </p>

        <CodeChecks
          v-if="application.active"
          :model-value="scopes"
          legend="Staff scopes"
          :options="SCOPE_OPTIONS"
          @update:model-value="saveScopes"
        />

        <BaseSwitch :model-value="application.active" label="Active" @update:model-value="toggleActive" />
        <p v-if="application.suspendedAt" class="caption">
          Turned off by staff on {{ formatShortDate(application.suspendedAt)
          }}{{ application.suspensionReason ? `: ${application.suspensionReason}` : '' }}
        </p>
        <p v-if="saveError" class="error-text" role="alert">{{ saveError }}</p>
      </section>

      <WebhookList
        v-if="application.active"
        v-model="webhooks"
        :load-error="webhooksError"
        :load-deliveries="loadDeliveries"
        :remove="removeWebhook"
      />

      <section class="surface-card app-detail__card">
        <h2 class="card-title">Players who authorized it</h2>
        <p v-if="playersError" class="error-text" role="alert">{{ playersError }}</p>
        <DataTable
          v-else
          :columns="PLAYER_COLUMNS"
          :rows="playerRows"
          :loading="playersLoading && !players.length"
          :refreshing="playersLoading && players.length > 0"
          :loading-rows="Math.min(row.authorizedPlayers, PLAYERS_SIZE) || 1"
          row-key="id"
          empty-message="Nobody has authorized it"
          dense
        >
          <template #cell-player="{ row: entry }">
            <UserChip :user="playerOf(entry)" size="sm" link />
          </template>
        </DataTable>
        <PaginationControls
          v-if="playersPages > 1"
          :page="playersPage"
          :total-pages="playersPages"
          @update:page="playersPage = $event"
        />
      </section>
    </template>

    <ConfirmModal v-bind="confirmModal">
      <BaseInput v-if="application?.active" v-model="reason" label="Reason, shown to the owner" maxlength="500" />
    </ConfirmModal>
  </div>
</template>

<style scoped>
.app-detail,
.app-detail__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  min-width: 0;
}

.app-detail__card {
  gap: var(--space-md);
  padding: var(--space-lg);
}

.app-detail__head {
  --mark-size: 72px;
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.app-detail__title {
  min-width: 0;
}

.app-detail__text {
  margin: 0;
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.app-detail__owner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
  margin: 0;
  font-size: var(--text-body);
  color: var(--text-secondary);
}
</style>
