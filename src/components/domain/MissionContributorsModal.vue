<script setup lang="ts">
import BaseModal from '@/components/common/BaseModal.vue'
import DataTable from '@/components/common/DataTable.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import UserChip from '@/components/domain/UserChip.vue'
import { useModalPages } from '@/composables/useModalPages'
import type { MissionContributorResponse, MissionResponse } from '@/types/api/missions'
import type { TableColumn, UserRefDisplay } from '@/types/display'
import type { Page, PaginationParams } from '@/types/pagination'
import { missionUnitLabel } from '@/utils/missions'
import { getRankClass } from '@/utils/ranking'
import { computed } from 'vue'

const props = defineProps<{
  mission: MissionResponse
  loadPage: (missionId: string, params: PaginationParams) => Promise<Page<MissionContributorResponse>>
}>()

const emit = defineEmits<{
  close: []
  navigate: []
}>()

const PAGE_SIZE = 10

const { items, page, totalPages, loading, refreshing, error } = useModalPages(
  (params) => props.loadPage(props.mission.id, params),
  { size: PAGE_SIZE, total: props.mission.contributors ?? 0, errorText: 'Could not load contributors' },
)

const paid = computed(() => props.mission.status === 'completed')

const columns = computed<TableColumn[]>(() => [
  { key: 'rank', label: 'Rank', align: 'right', mono: true, width: '72px' },
  { key: 'player', label: 'Player', align: 'left', primary: true },
  ...(paid.value ? [{ key: 'status', label: 'Reward', align: 'left', width: '120px' } as TableColumn] : []),
  { key: 'amount', label: 'Contributed', align: 'right', mono: true, width: '160px' },
])

const rows = computed(() =>
  items.value.map((row) => ({
    id: row.player.id,
    rank: row.rank,
    player: row.player,
    status: row.rewardedAt != null ? 'Rewarded' : 'Pending',
    amount: missionUnitLabel(props.mission.type, row.contribution),
  })),
)
</script>

<template>
  <BaseModal open :title="mission.name" max-width="620px" @close="emit('close')">
    <p v-if="error" class="caption contrib__error" role="alert">{{ error }}</p>
    <DataTable
      v-else
      class="contrib__table"
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :refreshing="refreshing"
      :loading-rows="PAGE_SIZE"
      row-key="id"
      empty-message="Nobody has contributed yet"
    >
      <template #cell-rank="{ value }">
        <span class="rank" :class="getRankClass(value as number)">#{{ value }}</span>
      </template>
      <template #cell-player="{ value }">
        <UserChip :user="(value as UserRefDisplay)" link @click="emit('navigate')" />
      </template>
      <template #mobile-card="{ row }">
        <span class="contrib__card">
          <span class="rank" :class="getRankClass(row.rank as number)">#{{ row.rank }}</span>
          <UserChip :user="(row.player as UserRefDisplay)" size="sm" link @click="emit('navigate')" />
          <span class="contrib__amount">{{ row.amount }}</span>
          <span v-if="paid" class="caption contrib__status">{{ row.status }}</span>
        </span>
      </template>
    </DataTable>

    <template v-if="totalPages > 1" #footer>
      <PaginationControls :page="page" :total-pages="totalPages" @update:page="page = $event" />
    </template>
  </BaseModal>
</template>

<style scoped>
.contrib__error {
  color: var(--error);
}

.contrib__error,
.contrib__table {
  min-height: calc(34px + 10 * 48px);
}

.contrib__card {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-xs) var(--space-sm);
  padding: var(--space-sm) var(--space-md);
}

.contrib__amount {
  font-family: var(--font-mono);
  font-size: var(--text-body);
  color: var(--text-primary);
}

.contrib__status {
  grid-column: 2 / -1;
}
</style>
