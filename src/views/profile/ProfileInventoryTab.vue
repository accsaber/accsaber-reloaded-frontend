<script setup lang="ts">
import BaseBanner from '@/components/common/BaseBanner.vue'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import SwapList from '@/components/common/SwapList.vue'
import PaginationControls from '@/components/common/PaginationControls.vue'
import CrateOpeningOverlay from '@/views/profile/CrateOpeningOverlay.vue'
import DisintegrateDialog from '@/views/profile/DisintegrateDialog.vue'
import InventoryToolbar from '@/views/profile/InventoryToolbar.vue'
import InventoryDetailPanel from '@/components/domain/InventoryDetailPanel.vue'
import InventoryItemCell from '@/components/domain/InventoryItemCell.vue'
import InventoryLayout, { INVENTORY_NARROW_QUERY } from '@/components/domain/InventoryLayout.vue'
import CratePoolPreview from '@/components/domain/CratePoolPreview.vue'
import PlayerTooltipCard from '@/components/domain/PlayerTooltipCard.vue'
import { useCrateContents } from '@/composables/useCrateContents'
import { useCrateModifiers } from '@/composables/useCrateModifiers'
import { useCrateUnusualEffects } from '@/composables/useCrateUnusualEffects'
import { useItemDownload } from '@/composables/useItemDownload'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { useOwnedItemIds } from '@/composables/useOwnedItemIds'
import { usePageableRoute } from '@/composables/usePageableRoute'
import { useQueryParams } from '@/composables/useQueryParams'
import { useReducedMotion } from '@/composables/useReducedMotion'
import {
  disintegrateItems,
  getUserInventory,
  getUserInventoryCrates,
} from '@/api/items'
import { parseApiError } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useEssenceStore } from '@/stores/essence'
import { useInventoryStore } from '@/stores/inventory'
import { useItemModifierStore } from '@/stores/itemModifiers'
import { useNotificationsStore } from '@/stores/notifications'
import { useThemeStore } from '@/stores/theme'
import type {
  CrateOpenResponse,
  DisintegrateEntryRequest,
  EquippedItemsResponse,
  InventoryEntry,
  ItemRarity,
  ItemResponse,
  ItemTypeKey,
  UserItemResponse,
} from '@/types/api/items'
import type { ItemVariant } from '@/types/cosmetics/common'
import type { UserRefDisplay } from '@/types/display'
import type { Page } from '@/types/pagination'
import { ESSENCE_GLYPH, formatEssence, formatEssenceAmount } from '@/utils/essence'
import { buildEffectLayers } from '@/utils/cosmetics/effectLayers'
import { readThemeValue } from '@/utils/cosmetics/readers'
import { resolveItemVariant } from '@/utils/items'
import { ALL_SLOT, INVENTORY_SLOTS, LOOK_TYPES, slotForType } from '@/views/profile/inventorySlots'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps<{
  userId: string
  userRef: UserRefDisplay
  equippedItems: EquippedItemsResponse
}>()

const authStore = useAuthStore()
const essenceStore = useEssenceStore()
const inventoryStore = useInventoryStore()
const itemModifierStore = useItemModifierStore()
const notificationsStore = useNotificationsStore()
const themeStore = useThemeStore()

const route = useRoute()
const { queryRef } = useQueryParams()
const reducedMotion = useReducedMotion()
const narrow = useMediaQuery(INVENTORY_NARROW_QUERY)
const phone = useMediaQuery(PHONE_MEDIA_QUERY)

const isOwnProfile = computed(() => authStore.isLoggedIn && authStore.userId === props.userId)
const canOfferTrade = computed(() => authStore.isLoggedIn && !!authStore.userId && authStore.userId !== props.userId)

const typeKeys = ref<string[]>([])
const rarities = ref<ItemRarity[]>([])
const modifierKeys = ref<string[]>([])
const collectionIds = ref<string[]>([])
const duplicates = ref(false)
const equipped = ref(false)
const search = ref('')

const slotParam = queryRef('slot')
const slot = computed(() => INVENTORY_SLOTS.find((s) => s.key === slotParam.value) ?? INVENTORY_SLOTS[0]!)
const slotIcons = Object.fromEntries(INVENTORY_SLOTS.map((s) => [s.key, s.icon]))

function setSlot(key: string) {
  slotParam.value = key === ALL_SLOT ? '' : key
}

const unownedParam = queryRef<'1'>('unowned')
const showUnowned = computed<boolean>({
  get: () => unownedParam.value === '1',
  set: (on) => {
    unownedParam.value = on ? '1' : ''
  },
})

const PAGE_SIZE = 32

const { currentPage, sortState, paginationParams, setPage, setSort, resetPage } = usePageableRoute({
  defaultSort: 'date',
  defaultOrder: 'desc',
  defaultSize: PAGE_SIZE,
  sortFieldMap: {
    date: 'awardedAt',
    name: 'item.name',
    type: 'item.type.key',
    serial: 'serialNumber',
    quantity: 'quantity',
    rarity: 'rarity',
  },
  secondarySort: null,
})

const collections = ref<ItemResponse[]>([])
const previewCrate = ref<ItemResponse | null>(null)

function openCratePreview(crate: ItemResponse) {
  mobileDetailOpen.value = false
  previewCrate.value = crate
}

async function fetchCollections() {
  try {
    collections.value = await getUserInventoryCrates(props.userId)
  } catch {
    collections.value = []
  }
}

const data = ref<Page<InventoryEntry> | null>(null)
const loading = ref(false)
const selectedLinkId = ref<string | null>(null)
const pendingHighlightId = ref(
  typeof route.query.inventoryHighlight === 'string' ? route.query.inventoryHighlight : null,
)
const flashLinkId = ref<string | null>(null)
let flashTimer: ReturnType<typeof setTimeout> | null = null
const actionBusy = ref(false)
const mobileDetailOpen = ref(false)
const MAX_SELECTION = 200

const selectMode = ref(false)
const selection = ref<UserItemResponse[]>([])
const pendingDisintegration = ref<UserItemResponse[]>([])
const disintegrateError = ref<string | null>(null)
const feedback = ref<{ variant: 'success' | 'error'; message: string } | null>(null)
let feedbackTimer: ReturnType<typeof setTimeout> | null = null

const unownedKeys = computed(
  () => new Set((data.value?.content ?? []).filter((u) => !u.linkId).map((u) => u.item.id)),
)

function isUnowned(userItem: UserItemResponse): boolean {
  return unownedKeys.value.has(userItem.linkId)
}

const items = computed<UserItemResponse[]>(() =>
  (data.value?.content ?? []).map((u) => ({ ...u, linkId: u.linkId ?? u.item.id })),
)

const totalPages = computed(() => data.value?.totalPages ?? 0)

const selectedItem = computed<UserItemResponse | null>(
  () => items.value.find((u) => u.linkId === selectedLinkId.value) ?? null,
)

interface CrateOpening {
  userItem: UserItemResponse
  result: CrateOpenResponse | null
  error: string | null
  busy: boolean
  equipBusy: boolean
  equippedLinkId: string | null
}

const crateOpening = ref<CrateOpening | null>(null)
const crateRefreshed = ref(false)

function patchOpening(patch: Partial<CrateOpening>) {
  if (crateOpening.value) Object.assign(crateOpening.value, patch)
}

const crateItem = computed(
  () => crateOpening.value?.userItem.item ?? selectedItem.value?.item ?? null,
)

const { contents: crateContents, loading: crateContentsLoading } = useCrateContents(crateItem)

const { modifiers: crateModifiers, loading: crateModifiersLoading } = useCrateModifiers(crateItem)

const {
  effects: crateEffects,
  loading: crateEffectsLoading,
  load: loadCrateEffects,
} = useCrateUnusualEffects(
  () => (crateItem.value?.typeKey === 'crate' ? crateItem.value.id : null),
)

const isCrateSelected = computed(() => selectedItem.value?.item.typeKey === 'crate')
const { ownedIds } = useOwnedItemIds(() => props.userId, isCrateSelected)

const isSelectedLocked = computed(() => !!selectedItem.value && isUnowned(selectedItem.value))

const isSelectedEquipped = computed(() => !!selectedItem.value && isEquipped(selectedItem.value))

const selectedEquippedVariantKey = computed<string | null>(() => {
  const it = selectedItem.value?.item
  if (!isSelectedEquipped.value || !it) return null
  return props.equippedItems[it.typeKey]?.variantKey ?? null
})

const previewVariantKey = ref<string | null>(null)

const selectedOnCard = computed(
  () => !!selectedItem.value && LOOK_TYPES.has(selectedItem.value.item.typeKey),
)

const look = computed<EquippedItemsResponse>(() => {
  const picked = selectedItem.value
  if (!picked || !selectedOnCard.value || isEquipped(picked)) return props.equippedItems
  return { ...props.equippedItems, [picked.item.typeKey]: { ...picked, variantKey: previewVariantKey.value } }
})

function isEquipped(userItem: UserItemResponse): boolean {
  if (isUnowned(userItem)) return false
  return props.equippedItems[userItem.item.typeKey]?.linkId === userItem.linkId
}

function applyPendingHighlight() {
  const linkId = pendingHighlightId.value
  if (!linkId || !items.value.some((u) => u.linkId === linkId)) return
  pendingHighlightId.value = null
  selectedLinkId.value = linkId
  flashLinkId.value = linkId
  void nextTick(() => {
    document
      .querySelector(`[data-link-id="${CSS.escape(linkId)}"]`)
      ?.scrollIntoView({ block: 'center', behavior: reducedMotion.value ? 'auto' : 'smooth' })
  })
  if (flashTimer) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => {
    flashLinkId.value = null
  }, 1600)
}

const request = computed(() => ({
  userId: props.userId,
  params: {
    ...paginationParams.value,
    typeKey: slot.value.types.length > 0
      ? slot.value.types
      : typeKeys.value.length > 0 ? (typeKeys.value as ItemTypeKey[]) : undefined,
    rarity: rarities.value.length > 0 ? rarities.value : undefined,
    modifierKey: modifierKeys.value.length > 0 ? modifierKeys.value : undefined,
    crateItemId: collectionIds.value.length > 0 ? collectionIds.value : undefined,
    duplicates: duplicates.value || undefined,
    equipped: equipped.value || undefined,
    search: search.value.trim() || undefined,
    includeUnowned: showUnowned.value,
  },
}))

let requestId = 0
const gridWide = ref(!!slot.value.wide)

async function fetchInventory(silent = false) {
  const id = ++requestId
  const { userId, params } = request.value
  if (!silent) loading.value = true
  try {
    const page = await getUserInventory(userId, params)
    if (id !== requestId) return
    data.value = page
    gridWide.value = !!slot.value.wide
    if (!items.value.some((u) => u.linkId === selectedLinkId.value)) {
      selectedLinkId.value = items.value.find(isEquipped)?.linkId ?? null
    }
    applyPendingHighlight()
  } catch {
    if (id === requestId) data.value = null
  } finally {
    if (id === requestId) loading.value = false
  }
}

function selectItem(linkId: string) {
  selectedLinkId.value = linkId
  if (narrow.value) mobileDetailOpen.value = true
}

function isDisintegratable(userItem: UserItemResponse): boolean {
  if (!isOwnProfile.value || isUnowned(userItem)) return false
  if (!userItem.item.tradeable || (userItem.item.worth ?? 0) <= 0) return false
  return !isEquipped(userItem)
}

const selectedLinkIds = computed(() => new Set(selection.value.map((u) => u.linkId)))

const selectionEssence = computed(() =>
  selection.value.reduce((sum, u) => sum + (u.item.worth ?? 0) * (u.quantity ?? 1), 0),
)

function toggleSelection(linkId: string) {
  if (selectedLinkIds.value.has(linkId)) {
    selection.value = selection.value.filter((u) => u.linkId !== linkId)
    return
  }
  if (selection.value.length >= MAX_SELECTION) return
  const target = items.value.find((u) => u.linkId === linkId)
  if (target && isDisintegratable(target)) selection.value = [...selection.value, target]
}

function selectPage() {
  const known = selectedLinkIds.value
  const additions = items.value.filter((u) => isDisintegratable(u) && !known.has(u.linkId))
  selection.value = [...selection.value, ...additions].slice(0, MAX_SELECTION)
}

function toggleSelectMode() {
  selectMode.value = !selectMode.value
  selection.value = []
}

function findOwnedLink(linkId: string): UserItemResponse | null {
  const target = items.value.find((u) => u.linkId === linkId)
  return target && !isUnowned(target) ? target : null
}

function reportActionError(err: unknown, fallback: string) {
  const parsed = parseApiError(err, fallback)
  showFeedback('error', parsed.fieldErrors[0]?.message ?? parsed.message)
}

function applyTheme(userItem: UserItemResponse, tokens: Record<string, string> | null | undefined) {
  if (!tokens) return
  themeStore.setThemeFromTokens(
    `item:${userItem.item.id}`,
    tokens,
    buildEffectLayers(userItem.modifiers, userItem.unusualEffect, userItem.serialNumber),
  )
}

async function equipLink(userItem: UserItemResponse, variantKey?: string) {
  await inventoryStore.equip(userItem.linkId, props.userId, variantKey)
  if (userItem.item.typeKey !== 'theme') return
  const value = variantKey
    ? resolveItemVariant(userItem.item.value as { variants?: ItemVariant[] }, variantKey)
    : userItem.item.value
  applyTheme(userItem, readThemeValue(value)?.tokens)
}

async function handleEquip(linkId: string, variantKey?: string) {
  const target = findOwnedLink(linkId)
  if (!target) return
  actionBusy.value = true
  try {
    await equipLink(target, variantKey)
  } catch (err) {
    reportActionError(err, variantKey ? 'Could not switch variant.' : 'Could not equip item.')
  } finally {
    actionBusy.value = false
  }
}

async function handleApplyThemeMode(linkId: string, alt: boolean) {
  const target = findOwnedLink(linkId)
  if (!target) return
  const theme = readThemeValue(target.item.value)
  const tokens = alt ? theme?.altTokens : theme?.tokens
  if (!tokens) return
  actionBusy.value = true
  try {
    if (!isEquipped(target)) await inventoryStore.equip(target.linkId, props.userId)
    applyTheme(target, tokens)
  } catch (err) {
    reportActionError(err, 'Could not apply theme.')
  } finally {
    actionBusy.value = false
  }
}

const { downloadingLinkId, download } = useItemDownload()

async function handleDownload(linkId: string) {
  if (downloadingLinkId.value) return
  const target = findOwnedLink(linkId)
  if (!target) return
  try {
    const filename = await download(target)
    showFeedback('success', `Saved ${filename}`)
  } catch (err) {
    showFeedback('error', parseApiError(err, 'Download failed - try again.').message)
  }
}

function showFeedback(variant: 'success' | 'error', message: string) {
  feedback.value = { variant, message }
  if (feedbackTimer) clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => {
    feedback.value = null
  }, 4000)
}

function mutateLink(linkId: string, nextQuantity: number | null) {
  const apply = <T extends { linkId?: string; quantity: number }>(list: T[]): T[] =>
    nextQuantity === null
      ? list.filter((u) => u.linkId !== linkId)
      : list.map((u) => (u.linkId === linkId ? { ...u, quantity: nextQuantity } : u))

  selection.value = apply(selection.value)

  if (data.value) {
    const removed = nextQuantity === null && data.value.content.some((u) => u.linkId === linkId)
    data.value = {
      ...data.value,
      content: apply(data.value.content),
      totalElements: removed ? Math.max(0, data.value.totalElements - 1) : data.value.totalElements,
    }
  }

  if (nextQuantity === null && selectedLinkId.value === linkId) selectedLinkId.value = null
}

function openDisintegrateDialog(targets: UserItemResponse[]) {
  if (targets.length === 0) return
  disintegrateError.value = null
  pendingDisintegration.value = targets
}

function handleDisintegrateRequest(linkId: string) {
  const target = findOwnedLink(linkId)
  if (target) openDisintegrateDialog([target])
}

function handleDisintegrateCancel() {
  if (actionBusy.value) return
  pendingDisintegration.value = []
  disintegrateError.value = null
}

function handleDisintegrateRemove(linkId: string) {
  if (actionBusy.value) return
  pendingDisintegration.value = pendingDisintegration.value.filter((u) => u.linkId !== linkId)
  selection.value = selection.value.filter((u) => u.linkId !== linkId)
  if (pendingDisintegration.value.length === 0) disintegrateError.value = null
}

function findOwnedCrateLink(itemId: string): UserItemResponse | null {
  return items.value.find((u) => u.item.id === itemId && !isUnowned(u)) ?? null
}

const canOpenAnother = computed(() => {
  const current = crateOpening.value
  return !!current && findOwnedCrateLink(current.userItem.item.id) !== null
})

async function requestCrateOpen(target: UserItemResponse) {
  try {
    const { openCrate } = await import('@/api/crates')
    const res = await openCrate(target.linkId)
    mutateLink(res.consumedLinkId, null)
    patchOpening({ result: res, busy: false })
    void notificationsStore.refresh()
  } catch (err) {
    const parsed = parseApiError(err, 'Could not open crate.')
    if (parsed.status === 404) mutateLink(target.linkId, null)
    patchOpening({ error: parsed.fieldErrors[0]?.message ?? parsed.message, busy: false })
  }
}

function startOpening(target: UserItemResponse) {
  crateRefreshed.value = false
  crateOpening.value = {
    userItem: target,
    result: null,
    error: null,
    busy: true,
    equipBusy: false,
    equippedLinkId: null,
  }
  requestCrateOpen(target)
}

function handleOpenCrate(linkId: string) {
  const target = findOwnedLink(linkId)
  if (!target || target.item.typeKey !== 'crate') return
  if (crateContentsLoading.value || crateContents.value.length === 0) return
  mobileDetailOpen.value = false
  startOpening(target)
  void nextTick(loadCrateEffects)
}

function handleOpenAnother() {
  const current = crateOpening.value
  if (!current || current.busy) return
  const next = findOwnedCrateLink(current.userItem.item.id)
  if (next) startOpening(next)
}

async function handleCrateEquip(reward: UserItemResponse) {
  if (!crateOpening.value || crateOpening.value.equipBusy) return
  patchOpening({ equipBusy: true })
  try {
    await equipLink(reward)
    patchOpening({ equipBusy: false, equippedLinkId: reward.linkId })
  } catch {
    patchOpening({ equipBusy: false })
  }
}

function handleCrateOpened() {
  crateRefreshed.value = true
  fetchInventory()
}

function handleCrateOverlayClose() {
  const reward = crateOpening.value?.result?.reward ?? null
  const refreshed = crateRefreshed.value
  crateOpening.value = null
  crateRefreshed.value = false
  if (reward) {
    pendingHighlightId.value = reward.linkId
    setSlot(slotForType(reward.item.typeKey))
  }
  if (!refreshed) fetchInventory()
}

async function handleDisintegrateConfirm(entries: DisintegrateEntryRequest[]) {
  if (entries.length === 0) return
  actionBusy.value = true
  try {
    const res = await disintegrateItems(entries)
    essenceStore.setBalance(res.balance)
    for (const entry of res.entries) mutateLink(entry.linkId, entry.remainingQuantity ?? null)
    showFeedback('success', `+${formatEssence(res.essenceGained)} essence`)
    pendingDisintegration.value = []
    disintegrateError.value = null
    selection.value = []
    selectMode.value = false
    mobileDetailOpen.value = false
    fetchInventory(true)
  } catch (err) {
    const parsed = parseApiError(err, 'Could not disintegrate.')
    disintegrateError.value = parsed.fieldErrors[0]?.message ?? parsed.message
    if (parsed.status === 409 && isOwnProfile.value && authStore.userId) {
      await inventoryStore.fetchEquipped(authStore.userId, true)
    }
    if (parsed.status === 404) fetchInventory(true)
  } finally {
    actionBusy.value = false
  }
}

watch([typeKeys, rarities, modifierKeys, collectionIds, duplicates, equipped, search], () => resetPage())

watch(() => JSON.stringify(request.value), () => fetchInventory(), { immediate: true })

watch(slot, () => {
  typeKeys.value = []
})

watch(showUnowned, () => {
  selectMode.value = false
  selection.value = []
})

watch(() => props.userId, (id) => {
  if (!id) return
  fetchCollections()
  if (isOwnProfile.value) essenceStore.fetchBalance(true)
}, { immediate: true })

watch([totalPages, currentPage], () => {
  if (loading.value) return
  if (totalPages.value >= 1 && currentPage.value > totalPages.value) {
    setPage(totalPages.value)
  }
})

onUnmounted(() => {
  if (feedbackTimer) clearTimeout(feedbackTimer)
  if (flashTimer) clearTimeout(flashTimer)
})
</script>

<template>
  <div class="inv-tab">
    <BaseBanner v-if="feedback" :variant="feedback.variant" role="status" @close="feedback = null">
      {{ feedback.message }}
    </BaseBanner>

    <InventoryLayout
      :wide="gridWide"
      :detail-open="mobileDetailOpen"
      :detail-title="selectedItem?.item.name"
      @close-detail="mobileDetailOpen = false"
    >
      <template #tabs>
        <BaseTabs :tabs="INVENTORY_SLOTS" :model-value="slot.key" variant="folder" label="Item type"
          :columns="phone ? INVENTORY_SLOTS.length : undefined" @update:model-value="setSlot">
          <template #tab="{ tab }">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="slotIcons[tab.key]" />
            </svg>
            <span class="inv-tab__slot-label">{{ tab.label }}</span>
          </template>
        </BaseTabs>
      </template>

      <template #toolbar>
        <InventoryToolbar
          v-model:search="search"
          v-model:show-unowned="showUnowned"
          v-model:type-keys="typeKeys"
          v-model:rarities="rarities"
          v-model:modifier-keys="modifierKeys"
          v-model:collection-ids="collectionIds"
          v-model:duplicates="duplicates"
          v-model:equipped="equipped"
          :user-id="userId"
          :sort-state="sortState"
          :collections="collections"
          :is-own-profile="isOwnProfile"
          :can-offer-trade="canOfferTrade"
          :select-mode="selectMode"
          :type-filter="slot.key === ALL_SLOT"
          :balance="essenceStore.balance"
          @sort="setSort"
          @toggle-select="toggleSelectMode"
        >
          <template #selection>
            <div class="inv-tab__selection">
              <span class="inv-tab__selection-count">{{ selection.length }} selected</span>
              <span class="inv-tab__selection-essence">
                <span class="inv-tab__glyph" aria-hidden="true">{{ ESSENCE_GLYPH }}</span>
                {{ formatEssenceAmount(selectionEssence) }}
              </span>
              <BaseButton size="sm" @click="selectPage">Select Page</BaseButton>
              <BaseButton size="sm" :disabled="selection.length === 0" @click="selection = []">Clear</BaseButton>
              <BaseButton variant="destructive" size="sm" :disabled="selection.length === 0"
                @click="openDisintegrateDialog([...selection])">
                Disintegrate
              </BaseButton>
            </div>
          </template>
        </InventoryToolbar>
      </template>

      <SwapList :key="String(gridWide)" class="inv-tab__swap" :items="items" :item-key="(userItem) => userItem.linkId"
        :loading="loading && !data" :refreshing="loading && !!data" :placeholders="PAGE_SIZE" quick>
        <template #placeholder>
          <div class="inv-tab__skeleton placeholder" aria-hidden="true" />
        </template>
        <template #default="{ item: userItem, swap }">
        <InventoryItemCell
          v-bind="swap"
          :data-link-id="userItem.linkId"
          :user-item="userItem"
          :selected="userItem.linkId === selectedLinkId"
          :highlighted="userItem.linkId === flashLinkId"
          :equipped="isEquipped(userItem)"
          :locked="isUnowned(userItem)"
          :select-mode="selectMode"
          :checked="selectedLinkIds.has(userItem.linkId)"
          :selectable="isDisintegratable(userItem)"
          @select="selectItem"
          @toggle="toggleSelection"
        />
        </template>
      </SwapList>

      <template v-if="!loading && items.length === 0" #empty>
        <EmptyState message="No items found." />
      </template>

      <template #footer>
        <PaginationControls
          v-if="totalPages > 1"
          :page="currentPage"
          :total-pages="totalPages"
          @update:page="setPage"
        />
      </template>

      <template #detail>
        <PlayerTooltipCard class="inv-tab__look" :user="userRef" :equipped="look" look-only />
        <InventoryDetailPanel
          :user-item="selectedItem"
          :can-manage="isOwnProfile"
          :equipped="isSelectedEquipped"
          :equipped-variant-key="selectedEquippedVariantKey"
          v-model:preview-variant-key="previewVariantKey"
          :hide-art="selectedOnCard"
          :busy="actionBusy"
          :locked="isSelectedLocked"
          :downloading="downloadingLinkId === selectedLinkId"
          :crate-contents="crateContents"
          :crate-contents-loading="crateContentsLoading"
          :crate-modifiers="crateModifiers"
          :crate-modifiers-loading="crateModifiersLoading"
          :crate-effects="crateEffects"
          :crate-effects-loading="crateEffectsLoading"
          :owned-item-ids="ownedIds"
          @load-crate-effects="loadCrateEffects"
          @equip="handleEquip"
          @apply-theme-mode="handleApplyThemeMode"
          @select-variant="handleEquip"
          @disintegrate="handleDisintegrateRequest"
          @open-crate="handleOpenCrate"
          @download="handleDownload"
          @preview-crate="openCratePreview"
        />
      </template>
    </InventoryLayout>

    <CratePoolPreview
      :open="previewCrate !== null"
      :crate="previewCrate"
      @close="previewCrate = null"
    />

    <DisintegrateDialog
      :open="pendingDisintegration.length > 0"
      :items="pendingDisintegration"
      :busy="actionBusy"
      :error="disintegrateError"
      @confirm="handleDisintegrateConfirm"
      @remove="handleDisintegrateRemove"
      @cancel="handleDisintegrateCancel"
    />

    <CrateOpeningOverlay
      v-if="crateOpening"
      :crate="crateOpening.userItem.item"
      :contents="crateContents"
      :crate-modifiers="crateModifiers"
      :global-modifiers="itemModifierStore.modifiers"
      :unusual-effects="crateEffects"
      :result="crateOpening.result?.reward ?? null"
      :error="crateOpening.error"
      :busy="crateOpening.busy"
      :can-open-another="canOpenAnother"
      :equip-busy="crateOpening.equipBusy"
      :equipped-link-id="crateOpening.equippedLinkId"
      @opened="handleCrateOpened"
      @close="handleCrateOverlayClose"
      @open-another="handleOpenAnother"
      @equip="handleCrateEquip"
    />
  </div>
</template>

<style scoped>
.inv-tab {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.inv-tab .inv-tab__look {
  --tooltip-avatar: 144px;
  --tooltip-avatar-room: var(--space-xl) var(--space-xl) var(--space-lg);
  width: 100%;
  margin-bottom: var(--space-md);
}

.inv-tab__swap {
  display: contents;
}

.inv-tab__skeleton {
  aspect-ratio: var(--cell-aspect, 1 / 1);
  background: var(--bg-base);
  border-radius: var(--radius-card);
}

@media (max-width: 767px) {
  .inv-tab__slot-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

.inv-tab__glyph {
  color: var(--tier-gold);
  line-height: 1;
}

.inv-tab__selection {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.inv-tab__selection-count {
  min-width: 10ch;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.inv-tab__selection-essence {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-family: var(--font-mono);
  font-size: var(--text-body);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
</style>
