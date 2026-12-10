<script lang="ts">
export const INVENTORY_NARROW_QUERY = '(max-width: 1023px)'
</script>

<script setup lang="ts">
import BaseModal from '@/components/common/BaseModal.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'

defineProps<{
  detailOpen: boolean
  detailTitle?: string
  wide?: boolean
}>()

defineEmits<{ closeDetail: [] }>()

const narrow = useMediaQuery(INVENTORY_NARROW_QUERY)
</script>

<template>
  <div class="inv-layout" :class="{ 'inv-layout--folder': $slots.tabs }">
    <div class="inv-layout__main">
      <div v-if="$slots.tabs" class="inv-layout__tabs">
        <slot name="tabs" />
      </div>
      <div class="inv-layout__panel" :class="{ 'inv-layout__panel--folder': $slots.tabs }">
        <slot name="toolbar" />
        <div class="inv-layout__body">
          <slot v-if="$slots.empty" name="empty" />
          <div v-else class="inv-layout__grid" :class="{ 'inv-layout__grid--wide': wide }">
            <slot />
          </div>
        </div>
        <slot name="footer" />
      </div>
    </div>

    <BaseModal v-if="narrow" :open="detailOpen" :title="detailTitle" @close="$emit('closeDetail')">
      <div class="inv-layout__sheet">
        <slot name="detail" />
      </div>
    </BaseModal>
    <aside v-else class="inv-layout__detail">
      <slot name="detail" />
    </aside>
  </div>
</template>

<style scoped>
.inv-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: var(--space-lg);
  align-items: start;
}

.inv-layout__main {
  min-width: 0;
}

.inv-layout--folder {
  gap: 0 var(--space-lg);
}

.inv-layout--folder .inv-layout__main {
  display: contents;
}

.inv-layout__tabs,
.inv-layout__panel--folder {
  grid-column: 1;
  min-width: 0;
}

.inv-layout--folder .inv-layout__detail {
  grid-area: 2 / 2;
}

.inv-layout__panel {
  --inv-cols: 5;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.inv-layout__panel--folder {
  padding: var(--space-md);
  background: var(--bg-surface);
  border-radius: 0 var(--radius-card) var(--radius-card) var(--radius-card);
  --cell-bg: var(--bg-base);
  --inv-cols: 8;
  --inv-rows: 4;
  min-height: calc(100vh - var(--navbar-height) - var(--space-md) * 2);
  --inv-wide-cols: 4;
  --inv-wide-rows: 8;
  --inv-height: calc(
    (100cqw - (var(--inv-cols) - 1) * var(--space-md)) / var(--inv-cols) * var(--inv-rows)
      + (var(--inv-rows) - 1) * var(--space-md)
  );
  container-type: inline-size;
}

.inv-layout__panel--folder .inv-layout__body {
  min-height: var(--inv-height);
}

.inv-layout__panel--folder .inv-layout__grid--wide {
  --cell-aspect: auto;
  grid-template-columns: repeat(var(--inv-wide-cols), 1fr);
  grid-auto-rows: calc(
    (var(--inv-height) - (var(--inv-wide-rows) - 1) * var(--space-sm)) / var(--inv-wide-rows)
  );
  gap: var(--space-sm);
}

.inv-layout__grid {
  display: grid;
  grid-template-columns: repeat(var(--inv-cols), 1fr);
  gap: var(--space-md);
}

.inv-layout__sheet :deep(.inv-detail) {
  padding: 0;
  background: transparent;
}

.inv-layout__detail {
  position: sticky;
  top: calc(var(--navbar-height) + var(--space-md));
  max-height: calc(100vh - var(--navbar-height) - var(--space-md) * 2);
  overflow-y: auto;
}

@media (max-width: 1023px) {
  .inv-layout {
    grid-template-columns: 1fr;
  }

  .inv-layout__panel {
    --inv-cols: 4;
  }

  .inv-layout__panel--folder {
    min-height: 0;
    --inv-cols: 6;
    --inv-rows: 6;
    --inv-wide-cols: 3;
    --inv-wide-rows: 11;
  }
}

@media (max-width: 639px) {
  .inv-layout__panel {
    --inv-cols: 3;
  }

  .inv-layout__panel--folder {
    --inv-cols: 4;
    --inv-rows: 8;
    --inv-wide-cols: 2;
    --inv-wide-rows: 16;
  }
}
</style>
