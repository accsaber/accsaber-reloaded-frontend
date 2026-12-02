<script setup lang="ts">
import { parseApiError } from '@/api/client'
import BaseTabs from '@/components/common/BaseTabs.vue'
import DataTable from '@/components/common/DataTable.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import UserChip from '@/components/domain/UserChip.vue'
import { usePageableRoute } from '@/composables/usePageableRoute'
import { useQueryParams } from '@/composables/useQueryParams'
import type { AdminApplicationResponse, ApplicationResponse } from '@/types/api/applications'
import type { TableColumn } from '@/types/display'
import { formatCount, formatShortDate } from '@/utils/formatters'
import { computed, defineAsyncComponent, ref, watch } from 'vue'

const ApplicationAdminDetail = defineAsyncComponent(() => import('./applications/ApplicationAdminDetail.vue'))

const PAGE_SIZE = 20
const FILTERS = [
  { key: '', label: 'All' },
  { key: 'true', label: 'Active' },
  { key: 'false', label: 'Off' },
]
const COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Application', sortable: true, primary: true },
  { key: 'owner', label: 'Owner', sortable: true, width: '260px' },
  { key: 'authorizedPlayers', label: 'Players', align: 'right', mono: true, width: '100px', format: (v) => formatCount(v as number) },
  { key: 'webhooks', label: 'Webhooks', align: 'right', mono: true, width: '110px', format: (v) => formatCount(v as number) },
  { key: 'createdAt', label: 'Created', sortable: true, width: '130px', format: (v) => formatShortDate(v as string) },
]

const { queryRef } = useQueryParams()
const { currentPage, sortState, paginationParams, setPage, setSort } = usePageableRoute({
  defaultSort: 'createdAt',
  defaultSize: PAGE_SIZE,
  sortFieldMap: { owner: 'owner.name' },
  initialOrder: { name: 'asc', owner: 'asc' },
  secondarySort: null,
})

const openId = queryRef('app')
const search = queryRef('q')
const active = queryRef('active')
const apps = ref<AdminApplicationResponse[]>([])
const totalPages = ref(0)
const loading = ref(true)
const error = ref('')

const rows = computed<Record<string, unknown>[]>(() =>
  apps.value.map((row) => ({
    ...row,
    id: row.application.id,
    name: row.application.name,
    owner: row.application.owner,
    createdAt: row.application.createdAt,
  })),
)

function appOf(row: Record<string, unknown>): ApplicationResponse {
  return row.application as ApplicationResponse
}

let requestId = 0

async function fetchApps() {
  if (openId.value) return
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const { getAdminApplications } = await import('@/api/admin/applications')
    const res = await getAdminApplications({
      ...paginationParams.value,
      search: search.value.trim() || undefined,
      active: active.value ? active.value === 'true' : undefined,
    })
    if (id !== requestId) return
    apps.value = res.content
    totalPages.value = res.totalPages
  } catch (err) {
    if (id === requestId) error.value = parseApiError(err, 'Could not load the applications').message
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch([paginationParams, search, active, openId], fetchApps, { immediate: true })
</script>

<template>
  <ApplicationAdminDetail v-if="openId" :application-id="openId" @back="openId = ''" />
  <div v-else class="apps">
    <div class="apps__controls">
      <SearchBox v-model="search" placeholder="Search application or owner" />
      <BaseTabs v-model="active" :tabs="FILTERS" variant="segmented" label="Status" />
    </div>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>

    <DataTable
      :columns="COLUMNS"
      :rows="rows"
      :sort-state="sortState"
      :loading="loading && !apps.length"
      :refreshing="loading && apps.length > 0"
      :loading-rows="PAGE_SIZE"
      :row-height="56"
      row-key="id"
      row-clickable
      empty-message="No applications match"
      @sort="setSort"
      @row-click="(row) => (openId = row.id as string)"
    >
      <template #cell-name="{ row }">
        <span class="apps__app">
          <ApplicationMark :id="appOf(row).id" :icon-url="appOf(row).iconUrl" />
          <span class="apps__name">{{ appOf(row).name }}</span>
          <span v-if="!appOf(row).active" class="caption">
            {{ appOf(row).suspendedAt ? 'Turned off by staff' : 'Turned off' }}
          </span>
        </span>
      </template>
      <template #cell-owner="{ row }">
        <UserChip :user="appOf(row).owner" size="sm" hide-clan />
      </template>
    </DataTable>

    <div class="apps__pages">
      <PaginationControls v-if="totalPages > 1" :page="currentPage" :total-pages="totalPages" @update:page="setPage" />
    </div>
  </div>
</template>

<style scoped>
.apps {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.apps__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
}

.apps__app {
  --mark-size: 28px;
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.apps__name {
  font-weight: 600;
  color: var(--text-primary);
}

.apps__pages {
  min-height: var(--control-h);
}
</style>
