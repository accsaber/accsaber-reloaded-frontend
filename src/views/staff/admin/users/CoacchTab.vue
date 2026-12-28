<script setup lang="ts">
import { parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import CopyField from '@/components/common/CopyField.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import AttemptRow from '@/components/domain/AttemptRow.vue'
import MapRow from '@/components/domain/MapRow.vue'
import UserPicker from '@/components/domain/UserPicker.vue'
import { usePageableRoute } from '@/composables/usePageableRoute'
import { useQueryParams } from '@/composables/useQueryParams'
import type { PlayCoachingResponse, PlayResponse } from '@/types/api/plays'
import { ref, shallowRef, watch } from 'vue'
import CoachingReport from './CoachingReport.vue'

const PAGE_SIZE = 20

const { queryRef, setQuery } = useQueryParams()
const { currentPage, setPage } = usePageableRoute({ defaultSort: 'endedAt' })

const player = queryRef('player')
const endedAt = queryRef('play')
const pasted = ref('')

const plays = shallowRef<PlayResponse[]>([])
const totalPages = ref(0)
const playsLoading = ref(false)
const playsError = ref('')

const coaching = shallowRef<PlayCoachingResponse | null>(null)
const coachingLoading = ref(false)
const coachingError = ref('')

function pickPlayer(userId: string | null) {
  setQuery({ player: userId ?? undefined, play: undefined })
}

function openPlay(at: string) {
  setQuery({ play: at.trim() }, { keepPage: true })
}

let playsRequest = 0
let coachingRequest = 0

watch([player, currentPage], async ([userId, page], [previousId]) => {
  const request = ++playsRequest
  playsError.value = ''
  playsLoading.value = !!userId
  if (userId !== previousId) {
    plays.value = []
    totalPages.value = 0
  }
  if (!userId) return
  try {
    const { getUserPlays } = await import('@/api/users')
    const found = await getUserPlays(userId, { page: page - 1, size: PAGE_SIZE })
    if (request !== playsRequest) return
    plays.value = found.content
    totalPages.value = found.totalPages
  } catch (err) {
    if (request !== playsRequest) return
    playsError.value = parseApiError(err, 'Could not load the plays').message
  }
  playsLoading.value = false
}, { immediate: true })

watch([player, endedAt], async ([userId, at]) => {
  const request = ++coachingRequest
  pasted.value = at
  coachingError.value = ''
  coachingLoading.value = !!userId && !!at
  if (!userId || !at) {
    coaching.value = null
    return
  }
  try {
    const { getPlayCoaching } = await import('@/api/admin/users')
    const found = await getPlayCoaching(userId, at)
    if (request !== coachingRequest) return
    coaching.value = found
  } catch (err) {
    if (request !== coachingRequest) return
    coaching.value = null
    coachingError.value = parseApiError(err, 'Could not load the coACCh').message
  }
  coachingLoading.value = false
}, { immediate: true })
</script>

<template>
  <div class="coacch">
    <form class="coacch__controls" @submit.prevent="openPlay(pasted)">
      <UserPicker :model-value="player || null" @update:model-value="pickPlayer" />
      <BaseInput v-model="pasted" placeholder="endedAt, like 2026-12-28T18:30:00Z" aria-label="endedAt" :disabled="!player" />
      <BaseButton :disabled="!player || !pasted.trim()">Open</BaseButton>
    </form>

    <div v-if="player" class="coacch__body">
      <section class="coacch__plays surface-card sticky-list" aria-label="Plays">
        <p v-if="playsError" class="error-text" role="alert">{{ playsError }}</p>
        <p v-else-if="!playsLoading && !plays.length" class="caption">No plays to show</p>
        <SwapList v-else class="coacch__list" :items="plays" :item-key="(play) => play.endedAt"
          :loading="playsLoading && !plays.length" :refreshing="playsLoading && plays.length > 0" :placeholders="PAGE_SIZE" quick>
          <template #placeholder>
            <SkeletonLoader class="placeholder" height="var(--row-h)" />
          </template>
          <template #default="{ item: play, swap }">
            <AttemptRow v-bind="swap" class="coacch__play" :attempt="{ date: play.endedAt, play }"
              :selected="play.endedAt === endedAt" @click="openPlay(play.endedAt)">
              <MapRow class="coacch__map" :map="play.map" :size="32" />
            </AttemptRow>
          </template>
        </SwapList>
        <div class="coacch__pages">
          <PaginationControls :page="currentPage" :total-pages="totalPages" @update:page="setPage" />
        </div>
      </section>

      <section class="coacch__report surface-card" aria-label="CoACCh">
        <CopyField v-if="endedAt" :value="`${player} ${endedAt}`" label="player ID and endedAt" />
        <p v-else class="caption">Pick a play</p>
        <p v-if="coachingError" class="error-text" role="alert">{{ coachingError }}</p>
        <CoachingReport v-if="coaching" :class="{ refreshing: coachingLoading }" :coaching="coaching" />
        <SkeletonLoader v-else-if="coachingLoading" class="placeholder" height="400px" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.coacch,
.coacch__report {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  min-width: 0;
}

.coacch__controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: var(--space-sm);
}

.coacch__body {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  align-items: start;
  gap: var(--space-md);
}

.coacch__plays {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm);
}

.coacch__list {
  --row-h: 48px;
  min-height: 0;
  overflow-y: auto;
}

.coacch__play {
  --attempt-text: 0 0 140px;
}

.coacch__map {
  flex: 1;
}

.coacch__pages {
  min-height: var(--control-h);
}

@media (max-width: 1100px) {
  .coacch__body {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .coacch__controls {
    grid-template-columns: minmax(0, 1fr);
  }

  .coacch__list {
    --row-h: 96px;
  }

  .coacch__list .coacch__play {
    --attempt-text: 1;
    flex-wrap: wrap;
    align-content: center;
    height: var(--row-h);
  }

  .coacch__map {
    flex-basis: 100%;
  }
}
</style>
