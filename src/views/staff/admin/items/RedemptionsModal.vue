<script setup lang="ts">
import { getRedemptions } from '@/api/admin/items'
import BaseModal from '@/components/common/BaseModal.vue'
import DataTable from '@/components/common/DataTable.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import UserChip from '@/components/domain/UserChip.vue'
import { useModalPages } from '@/composables/useModalPages'
import type { RedeemCodeResponse } from '@/types/api/admin'
import type { PlayerRef } from '@/types/api/common'
import type { TableColumn } from '@/types/display'
import { formatFullDateTime } from '@/utils/formatters'
import { computed } from 'vue'

const props = defineProps<{ entry: RedeemCodeResponse }>()

const emit = defineEmits<{ close: [] }>()

const PAGE_SIZE = 10

const COLUMNS: TableColumn[] = [
  { key: 'player', label: 'Player', primary: true },
  { key: 'redeemedAt', label: 'Redeemed', align: 'right', width: '200px', format: (v) => formatFullDateTime(v as string) },
]

const { items, page, totalPages, loading, refreshing, error } = useModalPages(
  (params) => getRedemptions(props.entry.id, params),
  { size: PAGE_SIZE, total: props.entry.redemptions, errorText: 'Could not load the players' },
)

const slots = Math.min(props.entry.redemptions, PAGE_SIZE)
const rows = computed(() => items.value.map((row) => ({ id: row.player.id, ...row })))
</script>

<template>
  <BaseModal open :title="`Who Redeemed ${entry.code}`" max-width="620px" @close="emit('close')">
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    <DataTable v-else class="redemptions" :style="{ '--rows': slots }" :columns="COLUMNS" :rows="rows" :loading="loading"
      :refreshing="refreshing" :loading-rows="slots" row-key="id" empty-message="Nobody redeemed this yet">
      <template #cell-player="{ value }">
        <UserChip :user="(value as PlayerRef)" link />
      </template>
    </DataTable>

    <template v-if="totalPages > 1" #footer>
      <PaginationControls :page="page" :total-pages="totalPages" @update:page="page = $event" />
    </template>
  </BaseModal>
</template>

<style scoped>
.redemptions {
  min-height: calc(34px + var(--rows) * 48px);
}
</style>
