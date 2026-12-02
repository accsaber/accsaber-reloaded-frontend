<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import { useFloatingPanel } from '@/composables/useFloatingPanel'
import type { ChatRelayResponse } from '@/types/api/applications'

defineProps<{ relays: ChatRelayResponse[]; canRemove?: boolean }>()

const emit = defineEmits<{ remove: [relay: ChatRelayResponse] }>()

const { isOpen, triggerRef, panelRef, panelStyle, toggle } = useFloatingPanel({
  width: 'auto',
  minWidth: 240,
  align: 'end',
  gap: 4,
})
</script>

<template>
  <button
    v-if="relays.length > 0"
    ref="triggerRef"
    type="button"
    class="chat-relays__trigger"
    :aria-expanded="isOpen"
    @click="toggle"
  >
    Relayed to Discord
  </button>
  <Teleport to="body">
    <Transition name="pop">
      <ul v-if="isOpen && relays.length > 0" ref="panelRef" class="chat-relays__panel" :style="panelStyle">
        <li v-for="relay in relays" :key="relay.id" class="chat-relays__row">
          <div class="chat-relays__info">
            <span class="chat-relays__label">{{ relay.label }}</span>
            <span class="caption">{{ relay.application.name }}, turned on by {{ relay.enabledBy.name }}</span>
          </div>
          <BaseButton v-if="canRemove" size="sm" variant="destructive" @click="emit('remove', relay)">
            Remove
          </BaseButton>
        </li>
      </ul>
    </Transition>
  </Teleport>
</template>

<style scoped>
.chat-relays__trigger {
  flex-shrink: 0;
  padding: var(--space-xs) 0;
  font: inherit;
  font-size: var(--text-caption);
  color: var(--text-secondary);
  background: none;
  border: none;
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease-out);
}

.chat-relays__trigger:hover,
.chat-relays__trigger[aria-expanded='true'] {
  color: var(--text-primary);
}

.chat-relays__panel {
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  margin: 0;
  padding: var(--space-md);
  list-style: none;
  background: var(--bg-elevated);
  border-radius: var(--radius-card);
}

.chat-relays__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.chat-relays__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.chat-relays__label {
  font-size: var(--text-body);
  color: var(--text-primary);
}
</style>
