<script setup lang="ts">
import MapRow from '@/components/domain/MapRow.vue'
import type { ComplexityDifficultyRow } from '@/types/api/complexity'
import { MAP_STATUS_LABELS } from '@/utils/constants'

defineProps<{
  row: ComplexityDifficultyRow
  size?: number
}>()
</script>

<template>
  <MapRow :map="row.map" :category-code="row.categoryCode" :size="size">
    <span v-if="row.status !== 'RANKED'" class="caption">{{ MAP_STATUS_LABELS[row.status] }}</span>
  </MapRow>
</template>
