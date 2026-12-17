<script setup lang="ts">
import { buildSnipePlaylistUrl } from '@/api/snipe'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import Breadcrumbs, { type Crumb } from '@/components/common/Breadcrumbs.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SortDirectionToggle from '@/components/common/SortDirectionToggle.vue'
import ThumbnailBackdrop from '@/components/cosmetics/thumbnails/ThumbnailBackdrop.vue'
import CategoryTabs from '@/components/domain/CategoryTabs.vue'
import LevelBadge from '@/components/domain/LevelBadge.vue'
import SnipeList from '@/components/domain/SnipeList.vue'
import SnipeTugOfWar, { type SnipeStandings } from '@/views/snipe/SnipeTugOfWar.vue'
import UserChip from '@/components/domain/UserChip.vue'
import { parseApiError } from '@/api/client'
import { pickAvatarUrl } from '@/utils/media'
import { useColorExtract } from '@/composables/useColorExtract'
import { useEquippedRenderProps } from '@/composables/useEquippedRenderProps'
import { usePageMeta } from '@/composables/usePageMeta'
import { useQueryParams } from '@/composables/useQueryParams'
import { useAuthStore } from '@/stores/auth'
import { useCategoryStore } from '@/stores/categories'
import { useInventoryStore } from '@/stores/inventory'
import { useThemeStore } from '@/stores/theme'
import type { EquippedItemsResponse } from '@/types/api/items'
import type { SnipeComparisonResponse, SnipeSort, SnipeUnplayed } from '@/types/api/snipe'
import type { LevelResponse, UserAllStatisticsResponse } from '@/types/api/users'
import type { CategoryCode, SortDirection, UserRefDisplay } from '@/types/display'
import type { Page } from '@/types/pagination'
import { brightenRgb } from '@/utils/color'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SnipeIcon from '@/components/domain/SnipeIcon.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const categoryStore = useCategoryStore()
const inventoryStore = useInventoryStore()
const themeStore = useThemeStore()
const { setQuery } = useQueryParams()

const SIZE_VALUES = [10, 20, 50, 100] as const
const DEFAULT_SIZE = 20
const ALL_SIZE_FOR_LIST = 100
const SIZE_OPTIONS = [
  ...SIZE_VALUES.map((n) => ({ value: String(n), label: `${n} Maps` })),
  { value: 'all', label: 'All Snipes' },
]

const SORT_OPTIONS: { value: SnipeSort; label: string; defaultDirection: SortDirection }[] = [
  { value: 'GAP', label: 'Closest Gap', defaultDirection: 'asc' },
  { value: 'AP_GAP', label: 'Most AP to Gain', defaultDirection: 'desc' },
  { value: 'TARGET_AP', label: 'Their AP', defaultDirection: 'desc' },
  { value: 'YOUR_AP', label: 'Your AP', defaultDirection: 'desc' },
  { value: 'RANK_GAP', label: 'Leaderboard Gap', defaultDirection: 'desc' },
]
const DEFAULT_SORT: SnipeSort = 'GAP'

const UNPLAYED_OPTIONS: { value: SnipeUnplayed; label: string }[] = [
  { value: 'EXCLUDE', label: 'Hide Unplayed' },
  { value: 'INCLUDE', label: 'Include Unplayed' },
  { value: 'ONLY', label: 'Only Unplayed' },
]
const DEFAULT_UNPLAYED: SnipeUnplayed = 'EXCLUDE'

const snipeCategoryCodes = computed(() =>
  categoryStore.categoryInfoList.filter((c) => c.code !== 'xp' && c.code !== 'overall').map((c) => c.code),
)

const targetId = computed(() => route.params.userId as string)
const sniperId = computed(() => authStore.userId)
const isValidPair = computed(() => !!sniperId.value && sniperId.value !== targetId.value)

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1))

const currentSize = computed<number | 'all'>(() => {
  if (route.query.size === 'all') return 'all'
  const n = Number(route.query.size)
  return (SIZE_VALUES as readonly number[]).includes(n) ? n : DEFAULT_SIZE
})

const currentCategory = computed<CategoryCode>({
  get: () => snipeCategoryCodes.value.find((code) => code === route.query.category) ?? 'overall',
  set: (code) => setQuery({ category: code === 'overall' ? undefined : code }),
})
const categoryParam = computed(() => (currentCategory.value === 'overall' ? undefined : currentCategory.value))

const currentSort = computed<SnipeSort>(() => {
  const raw = String(route.query.sort ?? '').toUpperCase()
  return SORT_OPTIONS.find((o) => o.value === raw)?.value ?? DEFAULT_SORT
})

const defaultDirection = computed(() => SORT_OPTIONS.find((o) => o.value === currentSort.value)?.defaultDirection ?? 'asc')

const currentDirection = computed<SortDirection>(() =>
  route.query.dir === 'asc' || route.query.dir === 'desc' ? route.query.dir : defaultDirection.value,
)

const currentUnplayed = computed<SnipeUnplayed>(() => {
  const raw = String(route.query.unplayed ?? '').toUpperCase()
  return UNPLAYED_OPTIONS.find((o) => o.value === raw)?.value ?? DEFAULT_UNPLAYED
})

const unplayedParam = computed(() => (currentUnplayed.value === DEFAULT_UNPLAYED ? undefined : currentUnplayed.value))

function setPage(page: number) {
  setQuery({ page: page > 1 ? String(page) : undefined }, { keepPage: true })
}

function toggleDirection() {
  const next: SortDirection = currentDirection.value === 'asc' ? 'desc' : 'asc'
  setQuery({ dir: next === defaultDirection.value ? undefined : next })
}

const target = ref<UserRefDisplay | null>(null)
const targetLevel = ref<LevelResponse | null>(null)
const sniperLevel = ref<LevelResponse | null>(null)
const targetEquipped = ref<EquippedItemsResponse>({})

const sniper = computed<UserRefDisplay | null>(() => authStore.authMe?.player ?? null)

const sniperRender = reactive(useEquippedRenderProps(() => inventoryStore.equipped))
const targetRender = reactive(useEquippedRenderProps(targetEquipped))

const players = computed(() => [
  { key: 'sniper', role: 'You', user: sniper.value, level: sniperLevel.value, render: sniperRender },
  { key: 'target', role: 'Target', user: target.value, level: targetLevel.value, render: targetRender },
])

const targetAvatar = computed(() => pickAvatarUrl(target.value))
const { dominantColor } = useColorExtract(targetAvatar)

const heroAccent = computed(() => {
  const raw = dominantColor.value
  if (!raw) return 'var(--accent-overall)'
  return themeStore.resolvedBase === 'dark' ? brightenRgb(raw, 60) : raw
})

const breadcrumbs = computed<Crumb[]>(() => [
  { label: 'Leaderboards', to: '/leaderboards' },
  ...(target.value ? [{ label: target.value.name, to: `/players/${targetId.value}` }] : []),
  { label: 'Snipe' },
])

usePageMeta({ title: computed(() => (target.value ? `Snipe ${target.value.name} | AccSaber` : undefined)) })

const data = ref<Page<SnipeComparisonResponse> | null>(null)
const loading = ref(true)
const error = ref('')
const rows = computed(() => data.value?.content ?? [])
const totalPages = computed(() => data.value?.totalPages ?? 0)
const emptyMessage = computed(() =>
  error.value || (currentUnplayed.value === 'ONLY' ? 'No unplayed maps' : 'No close scores'),
)

const sniperStats = ref<UserAllStatisticsResponse | null>(null)
const targetStats = ref<UserAllStatisticsResponse | null>(null)
const counts = ref<{ category: CategoryCode; forward: number; reverse: number; ranked: number } | null>(null)
const statsLoading = ref(true)
const countsLoading = ref(true)

const playlistUrl = computed(() =>
  sniperId.value
    ? buildSnipePlaylistUrl(sniperId.value, targetId.value, {
      size: currentSize.value === 'all' ? undefined : currentSize.value,
      category: categoryParam.value,
      sort: currentSort.value,
      direction: currentDirection.value,
      unplayed: unplayedParam.value,
    })
    : '',
)

function playsIn(category: CategoryCode, stats: UserAllStatisticsResponse): number {
  const codes = category === 'overall' ? snipeCategoryCodes.value : [category]
  const ids = new Set(codes.map((code) => categoryStore.getCategoryId(code)))
  return stats.categories.filter((c) => ids.has(c.categoryId)).reduce((sum, c) => sum + c.rankedPlays, 0)
}

const standings = computed<SnipeStandings | null>(() => {
  if (!sniperStats.value || !targetStats.value || !counts.value) return null
  const { category, forward, reverse, ranked } = counts.value
  const sniperAhead = Math.max(0, playsIn(category, sniperStats.value) - forward)
  const targetAhead = Math.max(0, playsIn(category, targetStats.value) - reverse)
  return { sniper: sniperAhead, target: targetAhead, unplayed: Math.max(0, ranked - sniperAhead - targetAhead) }
})

let playersRequest = 0

async function fetchPlayers() {
  if (!sniperId.value) return
  const id = ++playersRequest
  target.value = null
  targetLevel.value = null
  targetEquipped.value = {}
  sniperStats.value = null
  targetStats.value = null
  statsLoading.value = true
  inventoryStore.fetchEquipped(sniperId.value)
  const [{ getUser, getUserLevel, getUserAllStatistics }, { getUserEquippedItems }] = await Promise.all([
    import('@/api/users'),
    import('@/api/items'),
  ])
  const [t, tl, sl, te, ss, ts] = await Promise.allSettled([
    getUser(targetId.value),
    getUserLevel(targetId.value),
    getUserLevel(sniperId.value),
    getUserEquippedItems(targetId.value),
    getUserAllStatistics(sniperId.value),
    getUserAllStatistics(targetId.value),
  ])
  if (id !== playersRequest) return
  target.value = t.status === 'fulfilled' ? t.value : null
  targetLevel.value = tl.status === 'fulfilled' ? tl.value : null
  sniperLevel.value = sl.status === 'fulfilled' ? sl.value : null
  targetEquipped.value = te.status === 'fulfilled' ? te.value : {}
  sniperStats.value = ss.status === 'fulfilled' ? ss.value : null
  targetStats.value = ts.status === 'fulfilled' ? ts.value : null
  statsLoading.value = false
}

let listRequest = 0

async function fetchComparisons() {
  if (!sniperId.value) return
  const id = ++listRequest
  loading.value = true
  try {
    const { getClosestScores } = await import('@/api/snipe')
    const page = await getClosestScores(sniperId.value, targetId.value, {
      page: currentPage.value - 1,
      size: currentSize.value === 'all' ? ALL_SIZE_FOR_LIST : currentSize.value,
      category: categoryParam.value,
      sort: currentSort.value,
      direction: currentDirection.value,
      unplayed: unplayedParam.value,
    })
    if (id !== listRequest) return
    data.value = page
    error.value = ''
  } catch (err) {
    if (id !== listRequest) return
    data.value = null
    error.value = parseApiError(err, "Couldn't load the scores").message
  }
  loading.value = false
}

let countsRequest = 0

async function fetchCounts() {
  if (!sniperId.value) return
  const id = ++countsRequest
  const category = currentCategory.value
  const params = { page: 0, size: 1, category: categoryParam.value }
  countsLoading.value = !counts.value
  try {
    const [{ getClosestScores }, { getDifficulties }] = await Promise.all([import('@/api/snipe'), import('@/api/maps')])
    const [forward, reverse, ranked] = await Promise.all([
      getClosestScores(sniperId.value, targetId.value, params),
      getClosestScores(targetId.value, sniperId.value, params),
      getDifficulties({ status: 'RANKED', size: 1, categoryId: categoryStore.getCategoryId(params.category ?? '') }),
    ])
    if (id !== countsRequest) return
    counts.value = {
      category,
      forward: forward.totalElements,
      reverse: reverse.totalElements,
      ranked: ranked.totalElements,
    }
  } catch {
    if (id !== countsRequest) return
    counts.value = null
  }
  countsLoading.value = false
}

watch([sniperId, targetId], () => {
  if (!isValidPair.value) {
    router.replace({ name: 'player-profile', params: { userId: targetId.value } })
    return
  }
  data.value = null
  counts.value = null
  fetchPlayers()
}, { immediate: true })

watch(
  () => [sniperId.value, targetId.value, currentPage.value, currentSize.value, currentCategory.value,
    currentSort.value, currentDirection.value, currentUnplayed.value],
  () => { if (isValidPair.value) fetchComparisons() },
  { immediate: true },
)

watch([sniperId, targetId, currentCategory], () => {
  if (isValidPair.value) fetchCounts()
}, { immediate: true })
</script>

<template>
  <div class="snipe-page" :style="{ '--page-accent': heroAccent }">
    <Breadcrumbs :crumbs="breadcrumbs" />

    <header class="snipe-hero">
      <ThumbnailBackdrop v-for="p in players" :key="`thumb-${p.key}`" class="snipe-hero__thumb"
        :class="`snipe-hero__thumb--${p.key}`" :value="p.render.thumbnailValue" :effects="p.render.thumbnailEffects" />

      <div class="snipe-hero__players">
        <template v-for="(p, i) in players" :key="p.key">
          <SnipeIcon v-if="i === 1" class="snipe-hero__vs" :size="40" aria-hidden="true" />

          <div class="snipe-hero__player" :class="`snipe-hero__player--${p.key}`">
            <div class="snipe-hero__badge">
              <LevelBadge v-if="p.user" :class="{ 'snipe-hero__level--pending': !p.level }" :level="p.level?.level ?? 0"
                :current-xp="p.level?.xpForCurrentLevel ?? 0" :required-xp="p.level?.xpForNextLevel ?? 1"
                :avatar-url="pickAvatarUrl(p.user)" :fallback-title="p.level?.title" hide-progress
                :equipped-title="p.render.titleValue" :equipped-border-shape="p.render.borderShapeValue"
                :equipped-border-color="p.render.borderColorValue" :title-effects="p.render.titleEffects"
                :border-effects="p.render.borderEffects" />
              <SkeletonLoader v-else variant="avatar" width="var(--snipe-avatar)" height="var(--snipe-avatar)" />
            </div>
            <div class="snipe-hero__info">
              <span class="field-label">{{ p.role }}</span>
              <UserChip v-if="p.user" :user="p.user" size="lg" hide-avatar :name-tag="p.key === 'target' ? 'h1' : 'span'"
                class="snipe-hero__name" />
              <SkeletonLoader v-else width="140px" height="24px" />
            </div>
          </div>
        </template>
      </div>

      <SnipeTugOfWar :standings="standings" :loading="statsLoading || countsLoading" />
    </header>

    <section class="snipe-page__controls">
      <CategoryTabs v-model="currentCategory" :exclude="['xp']" />
      <BaseButton class="snipe-page__download" variant="primary" :href="rows.length ? playlistUrl : undefined"
        :disabled="!rows.length">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
        Download Playlist
      </BaseButton>
      <div class="snipe-page__filters">
        <div class="snipe-page__sort">
          <BaseSelect :model-value="currentSort" :options="SORT_OPTIONS"
            @update:model-value="setQuery({ sort: $event === DEFAULT_SORT ? undefined : $event.toLowerCase(), dir: undefined })" />
          <SortDirectionToggle :direction="currentDirection" @toggle="toggleDirection" />
        </div>
        <BaseSelect :model-value="currentUnplayed" :options="UNPLAYED_OPTIONS"
          @update:model-value="setQuery({ unplayed: $event === DEFAULT_UNPLAYED ? undefined : $event.toLowerCase() })" />
        <BaseSelect :model-value="String(currentSize)" :options="SIZE_OPTIONS"
          @update:model-value="setQuery({ size: $event === String(DEFAULT_SIZE) ? undefined : $event })" />
      </div>
    </section>

    <EmptyState v-if="!loading && !rows.length" :message="emptyMessage" />
    <SnipeList v-else :comparisons="rows" :loading="loading && !rows.length" :refreshing="loading && rows.length > 0"
      :placeholders="currentSize === 'all' ? ALL_SIZE_FOR_LIST : currentSize" />

    <div v-if="loading || totalPages > 1" class="snipe-page__pages">
      <PaginationControls :page="currentPage" :total-pages="totalPages" @update:page="setPage" />
    </div>
  </div>
</template>

<style scoped>
.snipe-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
}

.snipe-hero {
  --snipe-avatar: 140px;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  padding: var(--space-xl) var(--space-lg) var(--space-lg);
  background: var(--bg-surface);
  border-radius: var(--radius-card);
  overflow: hidden;
}

.snipe-hero > :not(.thumbnail-backdrop) {
  position: relative;
}

.snipe-hero__thumb {
  border-radius: 0;
  width: 60%;
}

.snipe-hero__thumb--sniper {
  inset: 0 auto 0 0;
  mask-image: linear-gradient(to right, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.2) 50%, transparent);
}

.snipe-hero__thumb--target {
  inset: 0 0 0 auto;
  mask-image: linear-gradient(to left, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.2) 50%, transparent);
}

.snipe-hero__players {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-lg);
}

.snipe-hero__player {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  min-width: 0;
}

.snipe-hero__player--target {
  flex-direction: row-reverse;
}

.snipe-hero__badge {
  flex-shrink: 0;
  min-height: calc(var(--snipe-avatar) + 38px);
}

.snipe-hero__badge :deep(.level-badge__stack) {
  width: var(--snipe-avatar);
  height: var(--snipe-avatar);
}

.snipe-hero__level--pending :deep(.level-badge__below) {
  visibility: hidden;
}

.snipe-hero__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-xs);
  min-width: 0;
}

.snipe-hero__player--target .snipe-hero__info {
  align-items: flex-end;
}

.snipe-hero__info .snipe-hero__name {
  font-size: var(--text-section-heading);
  font-weight: 600;
}

.snipe-hero__vs {
  color: var(--page-accent);
}

.snipe-page__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.snipe-page__filters {
  display: flex;
  flex: 1 0 100%;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.snipe-page__sort {
  display: flex;
  gap: var(--space-xs);
}

.snipe-page__filters :deep(.base-select__trigger) {
  min-width: 184px;
}

.snipe-page__pages {
  min-height: var(--control-h);
}

@media (max-width: 767px) {
  .snipe-hero {
    --snipe-avatar: 96px;
    padding: var(--space-lg) var(--space-md) var(--space-md);
  }

  .snipe-hero__players {
    gap: var(--space-sm);
  }

  .snipe-hero__player,
  .snipe-hero__player--target {
    flex-direction: column;
    gap: var(--space-sm);
  }

  .snipe-hero__vs {
    align-self: start;
    margin-top: calc((var(--snipe-avatar) - 40px) / 2);
  }

  .snipe-hero__info,
  .snipe-hero__player--target .snipe-hero__info {
    align-items: center;
    width: 100%;
    min-height: 72px;
  }

  .snipe-hero__info .snipe-hero__name {
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-xs) var(--space-sm);
    font-size: var(--text-card-title);
  }

  .snipe-hero__name :deep(.user-chip__name) {
    flex-basis: 100%;
    text-align: center;
  }

  .snipe-page__download {
    flex: 1 0 100%;
  }

  .snipe-page__filters > * {
    flex: 1 1 140px;
  }

  .snipe-page__sort {
    flex-basis: 100%;
  }

  .snipe-page__sort > :first-child {
    flex: 1;
  }

  .snipe-page__filters :deep(.base-select__trigger) {
    min-width: 0;
  }
}
</style>
