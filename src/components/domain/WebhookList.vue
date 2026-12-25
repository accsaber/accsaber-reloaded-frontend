<script setup lang="ts">
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import HintTooltip from '@/components/common/HintTooltip.vue'
import IconButton from '@/components/common/IconButton.vue'
import { parseApiError } from '@/api/client'
import { useConfirmAction } from '@/composables/useConfirmAction'
import type { WebhookDeliveryResponse, WebhookResponse } from '@/types/api/applications'
import { targetLabel } from '@/utils/webhookEvents'
import WebhookDeliveries from '@/components/domain/WebhookDeliveries.vue'
import { computed, ref } from 'vue'

const MAX_TARGETS = 200
const SHOWN_TARGETS = 3

const props = defineProps<{
  loadDeliveries: (webhookId: string) => Promise<WebhookDeliveryResponse[]>
  remove: (webhook: WebhookResponse) => Promise<void>
  setActive?: (webhook: WebhookResponse, active: boolean) => Promise<WebhookResponse>
  edit?: (webhook: WebhookResponse) => void
  loadError?: string | null
}>()
const webhooks = defineModel<WebhookResponse[]>({ required: true })

const openId = ref<string | null>(null)
const error = ref<string | null>(null)
const { confirmModal, ask } = useConfirmAction()

const usedTargets = computed(() =>
  webhooks.value.reduce((sum, webhook) => sum + Math.max(1, webhook.targets.length), 0),
)

function targetsNote({ targets }: WebhookResponse): string {
  if (targets.length === 0) return 'Whole site'
  const names = targets.slice(0, SHOWN_TARGETS).map(targetLabel).join(', ')
  return targets.length > SHOWN_TARGETS ? `${names} and ${targets.length - SHOWN_TARGETS} more` : names
}

function failureNote(webhook: WebhookResponse): string {
  const count = `${webhook.failureStreak} failed ${webhook.failureStreak === 1 ? 'delivery' : 'deliveries'} in a row`
  return webhook.active ? count : `Turned off after ${count}`
}

function deliveredNote(webhook: WebhookResponse): string {
  const recent = webhook.recentDeliveries
  return `${recent.filter((state) => state === 'delivered').length} of the last ${recent.length} delivered`
}

function replace(next: WebhookResponse) {
  webhooks.value = webhooks.value.map((webhook) => (webhook.id === next.id ? next : webhook))
}

async function toggle(webhook: WebhookResponse, active: boolean) {
  if (!props.setActive) return
  error.value = null
  replace({ ...webhook, active })
  try {
    replace(await props.setActive(webhook, active))
  } catch (err) {
    replace(webhook)
    error.value = parseApiError(err, 'Could not change the webhook').message
  }
}

function askDelete(webhook: WebhookResponse) {
  ask({
    title: 'Delete webhook',
    message: `Nothing more is sent to ${webhook.url}.`,
    confirmLabel: 'Delete',
    destructive: true,
    run: async () => {
      await props.remove(webhook)
      webhooks.value = webhooks.value.filter((other) => other.id !== webhook.id)
    },
  })
}
</script>

<template>
  <section class="surface-card webhooks">
    <header class="webhooks__head">
      <h2 class="card-title">Webhooks</h2>
      <template v-if="!loadError">
        <span class="caption webhooks__count">{{ usedTargets }} of {{ MAX_TARGETS }} targets</span>
        <slot name="actions" :full="usedTargets >= MAX_TARGETS" />
      </template>
    </header>

    <p v-if="loadError" class="error-text" role="alert">{{ loadError }}</p>
    <p v-else-if="webhooks.length === 0" class="caption">No webhooks yet</p>

    <div v-for="webhook in webhooks" :key="webhook.id" class="webhook">
      <div class="webhook__row reveal-host">
        <div class="webhook__main">
          <button
            type="button"
            class="webhook__toggle"
            :aria-expanded="openId === webhook.id"
            @click="openId = openId === webhook.id ? null : webhook.id"
          >
            <span class="webhook__url">{{ webhook.url }}</span>
            <span class="caption">{{ targetsNote(webhook) }}</span>
            <span class="caption webhook__events">{{ webhook.events.join(', ') }}</span>
            <span v-if="webhook.failureStreak > 0" class="caption webhook__warning">{{ failureNote(webhook) }}</span>
          </button>
          <HintTooltip
            v-if="webhook.recentDeliveries.length"
            :text="deliveredNote(webhook)"
            variant="bare"
            as="span"
            class="webhook__strip"
          >
            <template #trigger>
              <span
                v-for="(state, index) in webhook.recentDeliveries"
                :key="index"
                class="webhook__tick"
                :class="`webhook__tick--${state}`"
              />
            </template>
          </HintTooltip>
        </div>
        <BaseSwitch
          v-if="setActive"
          :model-value="webhook.active"
          :aria-label="`${webhook.url} active`"
          @update:model-value="(active) => toggle(webhook, active)"
        />
        <IconButton v-if="edit" class="reveal" icon="edit" label="Edit webhook" @click="edit(webhook)" />
        <IconButton class="reveal" label="Delete webhook" @click="askDelete(webhook)" />
      </div>
      <Transition name="collapse">
        <div v-if="openId === webhook.id" class="collapsible">
          <div>
            <WebhookDeliveries :load="() => loadDeliveries(webhook.id)" />
          </div>
        </div>
      </Transition>
    </div>

    <p v-if="error" class="error-text" role="alert">{{ error }}</p>

    <ConfirmModal v-bind="confirmModal" />
  </section>
</template>

<style scoped>
.webhooks {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
}

.webhooks__head {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.webhooks__count {
  margin-left: auto;
}

.webhook__row {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.webhook__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-xs);
  padding: var(--space-xs) 0;
}

.webhook__toggle {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0;
  font: inherit;
  text-align: left;
  color: var(--text-primary);
  background: none;
  border: none;
  cursor: pointer;
}

.webhook__url,
.webhook__events {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.webhook__url {
  font-size: var(--text-body);
  font-weight: 500;
  transition: color var(--dur-fast) var(--ease-out);
}

.webhook__toggle:hover .webhook__url {
  color: var(--page-accent, var(--accent));
}

.webhook__main .webhook__strip {
  flex-direction: row-reverse;
  gap: 1px;
}

.webhook__tick {
  width: 3px;
  height: 14px;
  background: var(--bg-overlay);
  border-radius: var(--radius-xs);
}

.webhook__tick--delivered {
  background: var(--success);
}

.webhook__tick--failed {
  background: var(--error);
}

.webhook__warning {
  color: var(--warning);
}
</style>
