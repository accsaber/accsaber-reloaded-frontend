<script setup lang="ts">
import { parseApiError } from '@/api/client'
import { getRedeemCodes, setRedeemCodeActive } from '@/api/admin/items'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import DataTable from '@/components/common/DataTable.vue'
import RewardTiles from '@/components/domain/RewardTiles.vue'
import { useNow } from '@/composables/useNow'
import type { RedeemCodeResponse } from '@/types/api/admin'
import type { TableColumn } from '@/types/display'
import { formatFullDateTime, formatRelativeDate } from '@/utils/formatters'
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'

const RedeemCodeModal = defineAsyncComponent(() => import('./RedeemCodeModal.vue'))
const RedemptionsModal = defineAsyncComponent(() => import('./RedemptionsModal.vue'))

const formatEdge = (value: unknown) => (value ? formatFullDateTime(value as string) : '–')

const COLUMNS: TableColumn[] = [
  { key: 'code', label: 'Code', primary: true, width: '200px' },
  { key: 'rewards', label: 'Rewards' },
  { key: 'redemptions', label: 'Redeemed', width: '110px' },
  { key: 'startsAt', label: 'Starts', width: '190px', format: formatEdge },
  { key: 'endsAt', label: 'Ends', width: '190px', format: formatEdge },
  { key: 'createdAt', label: 'Created', width: '110px', format: (v) => formatRelativeDate(v as string) },
  { key: 'active', label: 'On', width: '80px' },
  { key: 'actions', label: '', align: 'right', width: '100px' },
]

const codes = ref<RedeemCodeResponse[]>([])
const loading = ref(true)
const error = ref('')
const busyId = ref<string | null>(null)
const editing = ref<RedeemCodeResponse | null>(null)
const listing = ref<RedeemCodeResponse | null>(null)
const modalOpen = ref(false)
const modalMounted = ref(false)

const now = useNow()

const rows = computed<Record<string, unknown>[]>(() => codes.value.map((entry) => ({ ...entry, entry, live: isLive(entry) })))

function isLive({ active, startsAt, endsAt }: RedeemCodeResponse) {
  return active && (!startsAt || Date.parse(startsAt) <= now.value) && (!endsAt || Date.parse(endsAt) > now.value)
}

onMounted(async () => {
  try {
    codes.value = await getRedeemCodes()
  } catch (err) {
    error.value = parseApiError(err, 'Could not load the codes').message
  } finally {
    loading.value = false
  }
})

function openModal(entry: RedeemCodeResponse | null) {
  editing.value = entry
  modalMounted.value = true
  modalOpen.value = true
}

function store(saved: RedeemCodeResponse) {
  const known = codes.value.some((entry) => entry.id === saved.id)
  codes.value = known
    ? codes.value.map((entry) => (entry.id === saved.id ? saved : entry))
    : [saved, ...codes.value]
}

function onSaved(saved: RedeemCodeResponse) {
  store(saved)
  modalOpen.value = false
}

async function setActive(entry: RedeemCodeResponse, active: boolean) {
  busyId.value = entry.id
  error.value = ''
  try {
    store(await setRedeemCodeActive(entry.id, active))
  } catch (err) {
    error.value = parseApiError(err, 'Could not update that code').message
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <div class="redeem-codes">
    <BaseButton class="redeem-codes__new" variant="primary" @click="openModal(null)">New Code</BaseButton>

    <p v-if="error" class="error-text" role="alert">{{ error }}</p>

    <DataTable :columns="COLUMNS" :rows="rows" :loading="loading" :row-height="56" row-key="id" empty-message="No codes yet">
      <template #cell-code="{ row }">
        <span class="redeem-codes__code">{{ row.code }}</span>
      </template>
      <template #cell-rewards="{ row }">
        <RewardTiles :rewards="(row.entry as RedeemCodeResponse).rewards" />
      </template>
      <template #cell-redemptions="{ row }">
        <BaseButton size="sm" :disabled="!row.redemptions" :aria-label="`${row.redemptions} redeemed ${row.code}`"
          @click="listing = row.entry as RedeemCodeResponse">{{ (row.redemptions as number).toLocaleString() }}</BaseButton>
      </template>
      <template #cell-active="{ row }">
        <BaseSwitch :model-value="(row.active as boolean)" :aria-label="`${row.code} on`" :disabled="busyId === row.id"
          @update:model-value="setActive(row.entry as RedeemCodeResponse, $event)" />
      </template>
      <template #cell-actions="{ row }">
        <span :title="row.live ? 'Turn it off to edit' : undefined">
          <BaseButton size="sm" :disabled="(row.live as boolean) || busyId === row.id"
            @click="openModal(row.entry as RedeemCodeResponse)">Edit</BaseButton>
        </span>
      </template>
    </DataTable>

    <RedeemCodeModal v-if="modalMounted" :open="modalOpen" :entry="editing" @close="modalOpen = false" @saved="onSaved" />
    <RedemptionsModal v-if="listing" :entry="listing" @close="listing = null" />
  </div>
</template>

<style scoped>
.redeem-codes {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-width: 0;
}

.redeem-codes__new {
  align-self: flex-end;
}

.redeem-codes__code {
  font-weight: 600;
  color: var(--text-primary);
}
</style>
