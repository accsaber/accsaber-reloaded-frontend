<script setup lang="ts">
import DataTable from '@/components/common/DataTable.vue'
import type { WebhookDeliveryResponse } from '@/types/api/applications'
import type { TableColumn } from '@/types/display'
import { formatRelativeDate } from '@/utils/formatters'
import { onMounted, ref } from 'vue'

const props = defineProps<{ load: () => Promise<WebhookDeliveryResponse[]> }>()

function when(value: unknown): string {
  return typeof value === 'string' ? formatRelativeDate(value) : ''
}

function result(_: unknown, row: Record<string, unknown>): string {
  const delivery = row as unknown as WebhookDeliveryResponse
  if (delivery.attempts === 0) return 'Waiting'
  return delivery.lastStatus ? String(delivery.lastStatus) : 'No answer'
}

function resultClass(_: unknown, row: Record<string, unknown>): string | undefined {
  const delivery = row as unknown as WebhookDeliveryResponse
  if (delivery.deliveredAt) return 'deliveries__ok'
  return delivery.attempts > 0 ? 'deliveries__failed' : undefined
}

const COLUMNS: TableColumn[] = [
  { key: 'event', label: 'Event', flex: true, primary: true },
  { key: 'lastStatus', label: 'Answer', width: '110px', format: result, cellClass: resultClass },
  { key: 'attempts', label: 'Attempts', width: '90px', align: 'right' },
  { key: 'createdAt', label: 'Created', width: '130px', format: when },
  { key: 'nextAttemptAt', label: 'Next attempt', width: '130px', format: when },
]

const deliveries = ref<WebhookDeliveryResponse[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    deliveries.value = await props.load()
  } catch {
    deliveries.value = []
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DataTable
    class="deliveries"
    :columns="COLUMNS"
    :rows="deliveries as unknown as Record<string, unknown>[]"
    row-key="id"
    :loading="loading"
    :loading-rows="5"
    empty-message="Nothing was sent in the last days"
    dense
  />
</template>

<style scoped>
.deliveries :deep(.deliveries__ok) {
  color: var(--success);
}

.deliveries :deep(.deliveries__failed) {
  color: var(--error);
}
</style>
