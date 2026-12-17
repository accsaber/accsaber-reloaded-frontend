<script setup lang="ts">
import MapRow from '@/components/domain/MapRow.vue'
import { useCategoryStore } from '@/stores/categories'
import type { MapDifficultyRef } from '@/types/api/common'
import type { PlayerScope } from '@/types/api/relations'
import type { CampaignNodeDifficultyResponse } from '@/types/api/statistics'
import type { TableColumn } from '@/types/display'
import { formatUserValue, requirementLabel } from '@/utils/campaignLayout'
import { buildDifficultyRoute } from '@/utils/mapRoute'
import { ref, watch } from 'vue'
import StatsDetail from './StatsDetail.vue'
import StatsTable from './StatsTable.vue'
import { fmt, numCol, rateCol } from './statsFormat'
import { useLocalPages } from './useStatsBoard'

const props = defineProps<{
  campaignId: string
  campaignName: string
  scope: PlayerScope
}>()

const emit = defineEmits<{ close: [] }>()

const categoryStore = useCategoryStore()

function mapProps(map: MapDifficultyRef) {
  return {
    map,
    to: buildDifficultyRoute(map),
    categoryCode: map.categoryId ? categoryStore.getCategoryCode(map.categoryId) : null,
  }
}

function requirement(node: CampaignNodeDifficultyResponse): string {
  const parts = [
    node.requirementType
      ? `${requirementLabel(node.requirementType)} ${formatUserValue(node.requirementType, node.requirementValue)}`
      : 'No requirement',
  ]
  if (node.barrier) parts.push('Gate')
  if (node.terminal) parts.push('Final')
  return parts.join(' · ')
}

const COLUMNS: TableColumn[] = [
  { key: 'map', label: 'Map', align: 'left', noLink: true },
  {
    key: 'requirement', label: 'Requirement', align: 'left', width: '220px',
    format: (_, row) => requirement(row as unknown as CampaignNodeDifficultyResponse),
  },
  numCol('xp', 'XP', 80),
  numCol('unlocked', 'Unlocked', 110),
  numCol('cleared', 'Cleared', 100),
  { ...rateCol('clearRate', 'Clear Rate', 120), primary: true },
  numCol('medianDaysToClear', 'Median Days', 140, fmt.decimal),
]

const loading = ref(false)
const failed = ref(false)
const nodes = ref<CampaignNodeDifficultyResponse[]>([])

const { page, totalPages, pageItems } = useLocalPages(() => nodes.value as unknown as Record<string, unknown>[])

let requestId = 0

async function fetchNodes() {
  const id = ++requestId
  loading.value = true
  failed.value = false
  try {
    const { getCampaignHardestNodes } = await import('@/api/statistics')
    const result = await getCampaignHardestNodes(props.campaignId, props.scope)
    if (id !== requestId) return
    nodes.value = result
  } catch {
    if (id !== requestId) return
    nodes.value = []
    failed.value = true
  }
  loading.value = false
}

watch(() => JSON.stringify([props.campaignId, props.scope]), fetchNodes, { immediate: true })
</script>

<template>
  <StatsDetail :title="campaignName || 'Campaign'" back="Back to campaigns" :failed="failed" @close="emit('close')">
    <template v-if="nodes.length" #meta>{{ nodes.length }} nodes, hardest first</template>

    <StatsTable v-model:page="page" :columns="COLUMNS" :rows="pageItems" :loading="loading"
      :total-pages="totalPages" row-key="campaignDifficultyId" empty-message="No node data yet">
      <template #cell-map="{ row }">
        <MapRow v-bind="mapProps(row.map as MapDifficultyRef)" :size="32" @click.stop />
      </template>
    </StatsTable>
  </StatsDetail>
</template>
