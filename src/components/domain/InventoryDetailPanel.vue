<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import CratePreviewModal from '@/components/domain/CratePreviewModal.vue'
import FragmentedItem from '@/components/cosmetics/effects/FragmentedItem.vue'
import ItemPreview from '@/components/domain/ItemPreview.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import ModifierCompositions from '@/components/cosmetics/effects/ModifierCompositions.vue'
import { useItemEffects } from '@/composables/useItemEffects'
import { useItemTypeStore } from '@/stores/itemTypes'
import { useThemeStore } from '@/stores/theme'
import type {
  CrateContentResponse,
  CrateModifierResponse,
  ItemResponse,
  UnusualEffectResponse,
  UserItemResponse,
} from '@/types/api/items'
import type { ItemVariant } from '@/types/cosmetics/common'
import { formatEssence } from '@/utils/essence'
import { formatRelativeDate } from '@/utils/formatters'
import { displayItemName, isEquippableTypeKey, isTitleItem, obtainableUntilSentence, rarityClass, readItemVariants, readTrait, resolveItemVariant } from '@/utils/items'
import { readThemeValue } from '@/utils/cosmetics/readers'
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  userItem: UserItemResponse | null
  canManage: boolean
  canUnequip?: boolean
  sourceLabel?: string
  equipped: boolean
  equippedVariantKey?: string | null
  busy?: boolean
  locked?: boolean
  downloading?: boolean
  crateContents?: CrateContentResponse[]
  crateContentsLoading?: boolean
  crateModifiers?: CrateModifierResponse[]
  crateModifiersLoading?: boolean
  crateEffects?: UnusualEffectResponse[]
  crateEffectsLoading?: boolean
  ownedItemIds?: Set<string>
  hideArt?: boolean
}>()

const emit = defineEmits<{
  equip: [linkId: string]
  unequip: [typeKey: string]
  disintegrate: [linkId: string]
  download: [linkId: string]
  openCrate: [linkId: string]
  applyThemeMode: [linkId: string, alt: boolean]
  selectVariant: [linkId: string, variantKey: string]
  loadCrateEffects: []
  previewCrate: [crate: ItemResponse]
}>()

const itemTypeStore = useItemTypeStore()
const themeStore = useThemeStore()

const item = computed(() => props.userItem?.item ?? null)
const isCrate = computed(() => item.value?.typeKey === 'crate')

const themeValue = computed(() =>
  item.value?.typeKey === 'theme' ? readThemeValue(item.value.value) : null,
)
const themeModes = computed(() => {
  const tv = themeValue.value
  if (!tv?.altTokens) return null
  const label = (t: Record<string, string>) => (t.base === 'light' ? 'Light' : 'Dark')
  return [
    { alt: false, label: label(tv.tokens) },
    { alt: true, label: label(tv.altTokens) },
  ]
})
const activeThemeMode = computed<boolean | null>(() => {
  const tv = themeValue.value
  if (!tv?.altTokens || !props.equipped || !themeStore.activeTokens) return null
  const active = JSON.stringify(themeStore.activeTokens)
  if (active === JSON.stringify(tv.altTokens)) return true
  if (active === JSON.stringify(tv.tokens)) return false
  return null
})
const previewVariantKey = defineModel<string | null>('previewVariantKey', { default: null })

watch(() => props.userItem?.linkId, () => {
  previewVariantKey.value = null
})

const itemVariants = computed<ItemVariant[] | null>(() =>
  item.value ? readItemVariants(item.value.value) : null,
)
const activeVariantKey = computed<string | null>(() => {
  if (!itemVariants.value) return null
  if (!props.equipped) return previewVariantKey.value
  return props.equippedVariantKey ?? itemVariants.value[0]?.key ?? null
})
const previewItem = computed<ItemResponse | null>(() => {
  const it = item.value
  if (!it || !itemVariants.value) return it
  const key = activeVariantKey.value ?? itemVariants.value[0]?.key
  if (!key) return it
  return {
    ...it,
    value: resolveItemVariant(it.value as { variants?: ItemVariant[] }, key) as ItemResponse['value'],
  }
})

const { effectLayers, fragmentSpec, overlayLayers, tokenCtx, accent } = useItemEffects(
  () => props.userItem,
)
const unusualEffect = computed(() => props.userItem?.unusualEffect ?? null)
const traits = computed(() =>
  [readTrait(props.userItem?.item.value), readTrait(unusualEffect.value?.effectSpec)].filter((t): t is string => !!t),
)
const quantity = computed(() => props.userItem?.quantity ?? 1)
const pbCount = computed(() => props.userItem?.counters?.play_count ?? null)

const itemNameStyle = computed(() => (accent.value ? { color: accent.value } : undefined))

const fullItemName = computed(() => {
  const u = props.userItem
  if (!u) return ''
  return displayItemName(u.modifiers, u.item.name)
})

const typeName = computed(() => {
  if (!item.value) return ''
  return itemTypeStore.typeLabel(item.value.typeKey)
})

const equippable = computed(() => !!item.value && isEquippableTypeKey(item.value.typeKey))
const showEquipActions = computed(() => !props.locked && props.canManage && equippable.value && item.value?.active)
const showDownload = computed(() => !props.locked && props.canManage && !!item.value?.downloadable && item.value.active && !item.value.deprecated)

const untradeable = computed(() => !item.value?.tradeable)
const essenceWorth = computed(() => item.value?.worth ?? 0)
const showDisintegrate = computed(
  () => !props.locked && props.canManage && !untradeable.value && essenceWorth.value > 0,
)
const disintegrateEssence = computed(() => essenceWorth.value * quantity.value)
const showOpenCrate = computed(
  () => isCrate.value && props.canManage && !props.locked && !!item.value?.active && !item.value.deprecated,
)

const previewOpen = ref(false)

function openPreview() {
  previewOpen.value = true
  emit('loadCrateEffects')
}

const crateReady = computed(
  () => !props.crateContentsLoading && (props.crateContents ?? []).length > 0,
)
const showCrateEmptyNote = computed(
  () => showOpenCrate.value && !props.crateContentsLoading && !crateReady.value,
)

interface ChoiceGroup {
  label: string
  options: { key: string; label: string; active: boolean; pick: () => void }[]
}

const choiceGroups = computed<ChoiceGroup[]>(() => {
  const linkId = props.userItem?.linkId
  if (!linkId) return []
  const groups: ChoiceGroup[] = []
  if (itemVariants.value) {
    groups.push({
      label: 'Variant',
      options: itemVariants.value.map((variant) => ({
        key: variant.key,
        label: variant.label,
        active: activeVariantKey.value === variant.key,
        pick: () => {
          if (showEquipActions.value) emit('selectVariant', linkId, variant.key)
          else previewVariantKey.value = variant.key
        },
      })),
    })
  }
  if (themeModes.value && !props.locked) {
    groups.push({
      label: 'Theme mode',
      options: themeModes.value.map((mode) => ({
        key: mode.label,
        label: mode.label,
        active: activeThemeMode.value === mode.alt,
        pick: () => emit('applyThemeMode', linkId, mode.alt),
      })),
    })
  }
  return groups
})
const showActions = computed(() => isCrate.value || showEquipActions.value || showDownload.value || showDisintegrate.value)
const obtainableSentence = computed(() =>
  item.value ? obtainableUntilSentence(item.value) : null,
)
const hasMetaRows = computed(() => {
  if (props.locked) return item.value?.unlockLevel != null || !!item.value?.requirement
  return pbCount.value != null || !!unusualEffect.value || quantity.value > 1 || !!props.userItem?.crate
})

const sourceLabel = computed(() => {
  if (!props.userItem) return ''
  if (props.sourceLabel) return props.sourceLabel
  switch (props.userItem.source) {
    case 'milestone': return 'Earned from a milestone'
    case 'milestone_set': return 'Earned from a milestone set'
    case 'campaign_milestone':
    case 'campaign_difficulty':
    case 'campaign_completion': return 'Earned in a campaign'
    case 'level': return `Unlocked at level ${props.userItem.sourceId ?? '?'}`
    case 'trade': return 'Got in a trade'
    case 'manual': return 'Awarded by staff'
    case 'crate_drop': return 'Opened from a crate'
    case 'supporter_tier': return 'Given for supporting'
    case 'redeem_code': return 'Redeemed with a code'
    default: return 'Awarded'
  }
})

</script>

<template>
  <div v-if="userItem && item" class="inv-detail">
    <div
      v-if="!hideArt"
      class="inv-detail__art"
      :class="[rarityClass(item.rarity), { 'inv-detail__art--title-fx': isTitleItem(item.typeKey) }]"
    >
      <FragmentedItem v-if="fragmentSpec" :item="previewItem ?? item" :spec="fragmentSpec" :selected="true" />
      <ItemPreview v-else :item="previewItem ?? item" :effects="effectLayers" :context="tokenCtx" :selected="true" />
      <ModifierCompositions
        v-for="layer in overlayLayers"
        :key="layer.key"
        :spec="layer.spec"
        :context="tokenCtx"
        :type-key="item?.typeKey"
        measure-selector=".title-renderer, .item-preview > *"
      />
    </div>

    <div class="inv-detail__head">
      <div class="inv-detail__title-row">
        <h3 class="section-title" :style="itemNameStyle">
          {{ fullItemName }}
        </h3>
        <span v-if="!locked && userItem.serialNumber != null" class="inv-detail__serial">
          #{{ userItem.serialNumber }}
        </span>
      </div>
      <span class="inv-detail__kind">
        <span class="rarity-text" :class="rarityClass(item.rarity)">{{ item.rarity }}</span>
        {{ typeName }}
        <HintTooltip v-if="locked" variant="bare" as="span" text="Not in your inventory">
          <template #trigger>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" ry="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </template>
        </HintTooltip>
        <HintTooltip v-else-if="untradeable" variant="bare" as="span" text="Can't be traded or sold">
          <template #trigger>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M8 7h11l-3-3M16 17H5l3 3M4 4l16 16" />
            </svg>
          </template>
        </HintTooltip>
      </span>
    </div>

    <div v-if="showActions" class="inv-detail__actions">
      <div class="inv-detail__actions-row">
        <BaseButton
          v-if="showOpenCrate"
          variant="primary"
          size="md"
          :loading="busy"
          :disabled="!crateReady"
          @click="$emit('openCrate', userItem.linkId)"
        >
          Open crate
        </BaseButton>
        <BaseButton v-if="isCrate" size="md" @click="openPreview">Preview</BaseButton>

        <BaseButton
          v-if="showDownload"
          variant="primary"
          size="md"
          :loading="downloading"
          @click="$emit('download', userItem.linkId)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download
        </BaseButton>

        <BaseButton
          v-if="showEquipActions && !equipped"
          variant="primary"
          size="md"
          :loading="busy"
          @click="$emit('equip', userItem.linkId)"
        >
          Equip
        </BaseButton>
        <BaseButton
          v-else-if="showEquipActions && canUnequip"
          size="md"
          :loading="busy"
          @click="$emit('unequip', item.typeKey)"
        >
          Unequip
        </BaseButton>
        <BaseButton v-else-if="showEquipActions" size="md" disabled>Equipped</BaseButton>

        <BaseButton
          v-if="showDisintegrate"
          variant="destructive"
          size="md"
          :disabled="equipped || busy"
          @click="$emit('disintegrate', userItem.linkId)"
        >
          Disintegrate
          <span class="inv-detail__essence-yield">· +{{ formatEssence(disintegrateEssence) }}</span>
        </BaseButton>
      </div>
      <p v-if="showCrateEmptyNote" class="caption">Crates without revealed content cannot be opened.</p>
    </div>

    <p v-if="item.description" class="inv-detail__description">{{ item.description }}</p>
    <p v-for="trait in traits" :key="trait" class="caption">{{ trait }}</p>

    <CratePreviewModal
      v-if="isCrate"
      :open="previewOpen"
      :crate="item"
      :contents="crateContents ?? []"
      :contents-loading="crateContentsLoading"
      :modifiers="crateModifiers ?? []"
      :modifiers-loading="crateModifiersLoading"
      :effects="crateEffects ?? []"
      :effects-loading="crateEffectsLoading"
      :owned-item-ids="ownedItemIds"
      @close="previewOpen = false"
    />

    <div
      v-for="group in choiceGroups"
      :key="group.label"
      class="inv-detail__choices"
      role="group"
      :aria-label="group.label"
    >
      <button
        v-for="option in group.options"
        :key="option.key"
        type="button"
        class="inv-detail__choice"
        :class="{ 'inv-detail__choice--active': option.active }"
        :disabled="busy"
        @click="option.pick"
      >
        {{ option.label }}
      </button>
    </div>

    <dl v-if="hasMetaRows" class="inv-detail__meta">
      <template v-if="locked">
        <div v-if="item.unlockLevel != null" class="inv-detail__row">
          <dt>Unlock</dt>
          <dd class="inv-detail__mono">Level {{ item.unlockLevel }}</dd>
        </div>
        <div v-if="item.requirement" class="inv-detail__row">
          <dt>Requirement</dt>
          <dd>{{ item.requirement }}</dd>
        </div>
      </template>
      <template v-else>
        <div v-if="pbCount != null" class="inv-detail__row">
          <dt>PB Counter</dt>
          <dd class="inv-detail__mono">{{ pbCount }}</dd>
        </div>
        <div v-if="unusualEffect" class="inv-detail__row">
          <dt>Effect</dt>
          <dd>{{ unusualEffect.name || unusualEffect.key }}</dd>
        </div>
        <div v-if="quantity > 1" class="inv-detail__row">
          <dt>Quantity</dt>
          <dd class="inv-detail__mono">x{{ quantity }}</dd>
        </div>
        <div v-if="userItem.crate" class="inv-detail__row">
          <dt>Collection</dt>
          <dd>
            <button
              type="button"
              class="inv-detail__collection"
              :aria-label="`Preview ${userItem.crate.name}`"
              @click="emit('previewCrate', userItem.crate)"
            >
              <img
                v-if="userItem.crate.iconUrl"
                class="inv-detail__collection-icon"
                :src="userItem.crate.iconUrl"
                alt=""
                loading="lazy"
                decoding="async"
              />
              {{ userItem.crate.name }}
            </button>
          </dd>
        </div>
      </template>
    </dl>

    <p v-if="!locked && item.deprecated" class="inv-detail__notice">This item is no longer given out</p>

    <p v-if="obtainableSentence" class="caption">{{ obtainableSentence }}</p>
    <p v-if="!locked" class="caption">{{ userItem.reason || sourceLabel }} {{ formatRelativeDate(userItem.awardedAt) }}</p>
  </div>

  <div v-else class="inv-detail inv-detail--empty">
    <p>Select an item to see its details.</p>
  </div>
</template>

<style scoped>
.inv-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--bg-surface);
  border-radius: var(--radius-card);
}

.inv-detail--empty {
  align-items: center;
  justify-content: center;
  min-height: 240px;
  color: var(--text-secondary);
  font-size: var(--text-caption);
  text-align: center;
}

.inv-detail__art {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 1 / 1;
  max-height: 220px;
  background: var(--bg-base);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.inv-detail__art--title-fx :deep(.item-preview) {
  position: relative;
  z-index: 1;
}

.inv-detail__art img {
  max-width: 75%;
  max-height: 75%;
  object-fit: contain;
}

.inv-detail__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.inv-detail__title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-md);
}

.inv-detail__serial {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.inv-detail__kind {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--text-caption);
  color: var(--text-secondary);
}


.inv-detail__description {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-body);
  line-height: 1.5;
}

.inv-detail__meta {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin: 0;
}

.inv-detail__row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  font-size: var(--text-caption);
}

.inv-detail__row dt {
  color: var(--text-secondary);
}

.inv-detail__row dd {
  margin: 0;
  color: var(--text-primary);
  text-align: right;
}

.inv-detail__collection {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 0;
  background: none;
  border: none;
  color: inherit;
  font: inherit;
  text-align: right;
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out);
}

.inv-detail__collection:hover {
  color: var(--page-accent, var(--accent));
}

.inv-detail__collection-icon {
  width: 18px;
  height: 18px;
  border-radius: var(--radius-btn);
  object-fit: contain;
  flex-shrink: 0;
}

.inv-detail__mono {
  font-family: var(--font-mono);
}

.inv-detail__choices {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  min-width: 0;
}

.inv-detail__choice {
  flex: 1 1 auto;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: var(--space-xs) var(--space-sm);
  font-family: var(--font-sans);
  font-size: var(--text-caption);
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-btn);
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out),
    background var(--dur-fast) var(--ease-out);
}

.inv-detail__choice:hover:not(:disabled) {
  color: var(--text-primary);
  border-color: var(--text-tertiary);
}

.inv-detail__choice--active {
  color: var(--accent);
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}

.inv-detail__notice {
  margin: 0;
  color: var(--warning);
  font-size: var(--text-caption);
}

.inv-detail__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
}

.inv-detail__actions-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.inv-detail__essence-yield {
  font-variant-numeric: tabular-nums;
}
</style>
