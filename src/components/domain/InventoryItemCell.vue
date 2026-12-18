<script setup lang="ts">
import FragmentedItem from '@/components/cosmetics/effects/FragmentedItem.vue'
import ItemPreview from '@/components/domain/ItemPreview.vue'
import ModifierCompositions from '@/components/cosmetics/effects/ModifierCompositions.vue'
import ModifierMarks from '@/components/domain/ModifierMarks.vue'
import { useFloatingPanel } from '@/composables/useFloatingPanel'
import { useItemEffects } from '@/composables/useItemEffects'
import { useItemModifierStore } from '@/stores/itemModifiers'
import type { UserItemResponse } from '@/types/api/items'
import { displayItemName, isTitleItem, rarityClass } from '@/utils/items'
import { computed, onMounted, ref, useId, watch } from 'vue'

const props = defineProps<{
  userItem: UserItemResponse
  selected?: boolean
  equipped?: boolean
  locked?: boolean
  highlighted?: boolean
  selectMode?: boolean
  checked?: boolean
  selectable?: boolean
}>()

const emit = defineEmits<{
  select: [linkId: string]
  toggle: [linkId: string]
}>()

function onClick() {
  if (props.selectMode) {
    if (props.selectable) emit('toggle', props.userItem.linkId)
    return
  }
  emit('select', props.userItem.linkId)
}

const modifierStore = useItemModifierStore()

const item = computed(() => props.userItem.item)
const { modifiers, effectLayers, fragmentSpec, overlayLayers, tokenCtx, accent } = useItemEffects(
  () => props.userItem,
)
const quantity = computed(() => props.userItem.quantity ?? 1)

const itemNameStyle = computed(() => (accent.value ? { color: accent.value } : undefined))
const fullItemName = computed(() => displayItemName(modifiers.value, item.value.name))

const tipId = useId()
const { isOpen, triggerRef, panelRef, panelStyle, onTriggerEnter, onTriggerLeave } = useFloatingPanel({
  minWidth: 180,
  maxWidth: 260,
  side: 'above',
  align: 'center',
  gap: 8,
  hover: { openDelay: 0, closeDelay: 0 },
})

const confirmed = ref(false)

watch(() => props.equipped || (props.selectMode && props.checked), (now, was) => { confirmed.value = !!now && !was })

onMounted(() => {
  modifierStore.fetchModifiers()
})
</script>

<template>
  <div ref="triggerRef" class="inventory-cell-wrap" @mouseenter="onTriggerEnter" @mouseleave="onTriggerLeave">
    <button
      type="button"
      class="inventory-cell"
      :class="[
        rarityClass(item.rarity),
        {
          'inventory-cell--selected': selected,
          'inventory-cell--highlighted': highlighted,
          'inventory-cell--equipped': equipped,
          confirm: confirmed,
          'inventory-cell--locked': locked,
          'inventory-cell--title-fx': isTitleItem(item.typeKey),
          'inventory-cell--checked': selectMode && checked,
          'inventory-cell--unselectable': selectMode && !selectable,
        },
      ]"
      :aria-label="item.name"
      :aria-describedby="isOpen ? tipId : undefined"
      :aria-pressed="selectMode ? !!checked : selected"
      :disabled="selectMode && !selectable"
      @click="onClick"
      @animationend.self="confirmed = false"
    >
      <span class="inventory-cell__art">
        <FragmentedItem v-if="fragmentSpec" :item="item" :spec="fragmentSpec" :selected="selected" />
        <ItemPreview
          v-else
          :item="item"
          :effects="effectLayers"
          :context="tokenCtx"
          :selected="selected"
          hide-stat-counters
        />
      </span>

      <ModifierCompositions
        v-for="layer in overlayLayers"
        :key="layer.key"
        :spec="layer.spec"
        :context="tokenCtx"
        :type-key="item.typeKey"
        measure-selector=".title-renderer, .item-preview > *"
        hide-stat-counters
      />

      <span v-if="selectMode && selectable" class="inventory-cell__check" aria-hidden="true">
        <svg v-if="checked" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
      <span v-else-if="!locked && !item.tradeable" class="inventory-cell__corner inventory-cell__untradeable">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Can't be traded or sold">
          <path d="M8 7h11l-3-3M16 17H5l3 3M4 4l16 16" />
        </svg>
      </span>

      <svg v-if="equipped && !locked" class="inventory-cell__equipped" width="16" height="16" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
        role="img" aria-label="Equipped">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      <span v-if="!locked && quantity > 1" class="inventory-cell__qty">x{{ quantity }}</span>

      <ModifierMarks v-if="!locked" :modifiers="modifiers" :serial="userItem.serialNumber" />
      <span v-else class="inventory-cell__corner inventory-cell__lock" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2" ry="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </span>
    </button>

    <Teleport to="body">
      <Transition name="pop">
        <div
          v-if="isOpen"
          :id="tipId"
          ref="panelRef"
          class="inventory-cell-tooltip"
          :style="panelStyle"
          role="tooltip"
        >
          <span class="inventory-cell-tooltip__name" :style="itemNameStyle">{{ fullItemName }}</span>
          <p v-if="item.description" class="caption">{{ item.description }}</p>
          <span class="inventory-cell-tooltip__meta">
            <span class="inventory-cell-tooltip__rarity" :class="rarityClass(item.rarity)">{{ item.rarity }}</span>
            <template v-if="!locked && userItem.serialNumber != null"> · #{{ userItem.serialNumber }}</template>
          </span>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.inventory-cell-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: var(--cell-aspect, 1 / 1);
  container-type: inline-size;
  container-name: inv-cell;
}

.inventory-cell-tooltip {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-elevated);
  border: 1px solid var(--bg-overlay);
  border-radius: var(--radius-card);
  pointer-events: none;
  z-index: 10000;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
}

.inventory-cell-tooltip__name {
  font-size: var(--text-body);
  font-weight: 600;
}

.inventory-cell-tooltip__meta {
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  color: var(--text-secondary);
}

.inventory-cell-tooltip__rarity {
  color: var(--rarity-color);
  text-transform: capitalize;
}

.inventory-cell {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0;
  box-sizing: border-box;
  background: var(--cell-bg, var(--bg-surface));
  border: 1px solid var(--rarity-color);
  border-radius: var(--radius-card);
  cursor: pointer;
  overflow: hidden;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.inventory-cell:hover {
  background: var(--bg-elevated);
  transform: scale(1.02);
}

.inventory-cell.inventory-cell--equipped {
  background: color-mix(in srgb, var(--accent) 20%, var(--cell-bg, var(--bg-surface)));
}

.inventory-cell--selected,
.inventory-cell--checked {
  background: var(--bg-elevated);
  border-color: var(--rarity-color);
  box-shadow: inset 0 0 0 1px var(--rarity-color);
}

.inventory-cell--unselectable {
  opacity: 0.35;
  cursor: not-allowed;
}

.inventory-cell--unselectable:hover {
  transform: none;
}

.inventory-cell__check {
  position: absolute;
  bottom: var(--space-xs);
  right: var(--space-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--bg-base);
  background: var(--bg-base);
  border: 1px solid var(--text-tertiary);
  border-radius: var(--radius-btn);
  pointer-events: none;
}

.inventory-cell--checked .inventory-cell__check {
  background: var(--rarity-color);
  border-color: var(--rarity-color);
}

.inventory-cell--highlighted {
  animation: inventory-cell-flash calc(var(--dur-enter) * 3) var(--ease-out) 2;
}

@keyframes inventory-cell-flash {
  0%,
  100% {
    border-color: var(--rarity-color);
  }
  40% {
    border-color: var(--text-primary);
  }
}

@media (prefers-reduced-motion: reduce) {
  .inventory-cell--highlighted {
    animation: none;
  }
}

.inventory-cell--locked {
  opacity: 0.5;
}

.inventory-cell--locked .inventory-cell__art {
  filter: grayscale(0.6);
}

.inventory-cell__lock {
  left: var(--space-xs);
}

.inventory-cell__untradeable {
  right: var(--space-xs);
}

.inventory-cell__corner {
  position: absolute;
  bottom: var(--space-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: var(--text-secondary);
  pointer-events: none;
}

.inventory-cell__art {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.inventory-cell--title-fx .inventory-cell__art {
  position: relative;
  z-index: 1;
}

.inventory-cell__equipped {
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  width: var(--space-lg);
  height: var(--space-lg);
  padding: var(--space-xs);
  color: var(--bg-base);
  background: var(--accent);
  border-bottom-right-radius: var(--radius-card);
}

.inventory-cell__qty {
  position: absolute;
  top: var(--space-xs);
  right: var(--space-xs);
  font-family: var(--font-mono);
  font-size: var(--text-caption);
  font-weight: 600;
  line-height: 1;
  color: var(--text-primary);
  pointer-events: none;
}
</style>
