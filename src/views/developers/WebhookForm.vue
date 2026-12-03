<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import UserPicker from '@/components/domain/UserPicker.vue'
import type {
  AuthorizedPlayerResponse,
  StaffScope,
  WebhookFormat,
  WebhookResponse,
  WebhookTargetType,
} from '@/types/api/applications'
import { eventAllows, WEBHOOK_EVENTS, type WebhookEventRule } from '@/utils/webhookEvents'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { computed, ref, watch } from 'vue'
import CodeChecks from '@/components/domain/CodeChecks.vue'
import TargetSearch from './TargetSearch.vue'

type TargetKey = WebhookTargetType | 'site'

const FORMATS = [
  { key: 'json', label: 'JSON' },
  { key: 'discord', label: 'Discord message' },
]

const TARGETS: { key: TargetKey; label: string }[] = [
  { key: 'site', label: 'Whole site' },
  { key: 'player', label: 'Player' },
  { key: 'clan', label: 'Clan' },
  { key: 'campaign', label: 'Campaign' },
  { key: 'map', label: 'Map' },
]

const props = defineProps<{
  open: boolean
  applicationId: string
  staffScopes: StaffScope[]
}>()

const emit = defineEmits<{ close: []; created: [webhook: WebhookResponse] }>()

const url = ref('')
const format = ref<WebhookFormat>('json')
const targetKey = ref<TargetKey>('site')
const targetId = ref<string | null>(null)
const picked = ref<string[]>([])
const userId = ref('')
const hideDisabled = ref(false)
const phone = useMediaQuery(PHONE_MEDIA_QUERY)
const players = ref<AuthorizedPlayerResponse[] | null>(null)
const saving = ref(false)
const formError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})

const target = computed(() => (targetKey.value === 'site' ? null : targetKey.value))
const events = computed(() =>
  WEBHOOK_EVENTS.filter((event) => !event.staff || props.staffScopes.includes(event.staff)),
)
const eventOptions = computed(() =>
  events.value
    .map((event) => {
      const disabled = !eventAllows(event, target.value)
      return { value: event.name, disabled, hint: disabled ? offReason(event) : undefined }
    })
    .filter((option) => !hideDisabled.value || !option.disabled),
)
const chosen = computed(() => events.value.filter((event) => picked.value.includes(event.name)))
const blockedTargets = computed(() =>
  TARGETS.filter(({ key }) => chosen.value.some((event) => !eventAllows(event, key === 'site' ? null : key))).map(
    ({ key }) => key,
  ),
)
const blockedNote = computed(() => {
  if (blockedTargets.value.length === 0) return ''
  const labels = TARGETS.filter(({ key }) => blockedTargets.value.includes(key)).map(({ label }) => label)
  const cause = chosen.value
    .filter((event) => blockedTargets.value.some((key) => !eventAllows(event, key === 'site' ? null : key)))
    .map((event) => event.name)
  return `${labels.join(', ')} ${labels.length === 1 ? 'is' : 'are'} off because of ${cause.join(', ')}`
})
function offReason(event: WebhookEventRule): string {
  if (event.targets.length === 0) return 'whole site only'
  return `${event.targets.join(' or ')} only`
}
const neededScopes = computed(() => chosen.value.flatMap((event) => (event.grant ? [event.grant] : [])))
const ownNotifications = computed(() => picked.value.includes('notification.created'))
const chatEvents = computed(() => chosen.value.some((event) => event.grant && event.name.endsWith('chat.message')))
const playerOptions = computed(() =>
  (players.value ?? [])
    .filter((entry) => neededScopes.value.every((scope) => entry.scopes.includes(scope)))
    .map((entry) => ({ value: entry.player.id, label: entry.player.name })),
)
const ready = computed(
  () =>
    !!url.value.trim() &&
    picked.value.length > 0 &&
    (!target.value || ownNotifications.value || !!targetId.value) &&
    (neededScopes.value.length === 0 || !!userId.value),
)

watch(targetKey, () => {
  targetId.value = null
})

watch(
  () => neededScopes.value.length > 0,
  async (needed) => {
    if (!needed || players.value) return
    const { getApplicationPlayers } = await import('@/api/applications')
    players.value = (await getApplicationPlayers(props.applicationId, { size: 100 }).catch(() => null))?.content ?? []
  },
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    url.value = ''
    picked.value = []
    targetKey.value = 'site'
    userId.value = ''
    formError.value = null
    fieldErrors.value = {}
  },
)

async function submit() {
  if (!ready.value || saving.value) return
  saving.value = true
  formError.value = null
  fieldErrors.value = {}
  try {
    const { createWebhook } = await import('@/api/applications')
    const created = await createWebhook(props.applicationId, {
      url: url.value.trim(),
      format: format.value,
      events: picked.value,
      targetType: target.value ?? undefined,
      targetId: (ownNotifications.value ? userId.value : targetId.value) ?? undefined,
      userId: neededScopes.value.length > 0 ? userId.value : undefined,
    })
    emit('created', created)
  } catch (err) {
    const parsed = parseApiError(err, 'Could not create the webhook')
    fieldErrors.value = fieldMessages(parsed)
    if (parsed.status === 403) fieldErrors.value = { userId: parsed.message }
    else if (parsed.fieldErrors.length === 0) formError.value = parsed.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :open="open" title="New webhook" max-width="640px" @close="emit('close')">
    <form class="webhook-form" @submit.prevent="submit">
      <BaseInput
        v-model="url"
        label="URL"
        type="url"
        placeholder="https://example.com/accsaber"
        :error="fieldErrors.url"
      />
      <div class="webhook-form__row">
        <BaseTabs v-model="format" class="webhook-form__tabs" :tabs="FORMATS" variant="segmented" label="Format" />
        <BaseSwitch v-model="hideDisabled" label="Hide disabled" />
      </div>

      <div class="webhook-form__group">
        <span class="field-label">Events about</span>
        <BaseTabs
          v-model="targetKey"
          class="webhook-form__tabs"
          :tabs="TARGETS"
          :disabled-keys="blockedTargets"
          :columns="phone ? 3 : undefined"
          variant="segmented"
          label="Target"
        />
        <Transition name="collapse">
          <div v-if="target && !ownNotifications" class="collapsible webhook-form__fold">
            <div class="webhook-form__group">
              <UserPicker v-if="target === 'player'" v-model="targetId" />
              <TargetSearch v-else :key="target" v-model="targetId" :type="target" :error="fieldErrors.targetId" />
              <span v-if="target === 'player' && fieldErrors.targetId" class="error-text">
                {{ fieldErrors.targetId }}
              </span>
            </div>
          </div>
        </Transition>
      </div>

      <CodeChecks v-model="picked" legend="Events" :options="eventOptions" />
      <Transition name="collapse">
        <div v-if="fieldErrors.events" class="collapsible webhook-form__fold">
          <span class="error-text">{{ fieldErrors.events }}</span>
        </div>
      </Transition>
      <Transition name="collapse">
        <div v-if="blockedNote" class="collapsible webhook-form__fold">
          <span class="caption">{{ blockedNote }}</span>
        </div>
      </Transition>

      <Transition name="collapse">
        <div v-if="neededScopes.length > 0" class="collapsible webhook-form__fold">
          <div class="webhook-form__group">
            <BaseSelect
              v-model="userId"
              :options="playerOptions"
              label="Player who authorized the application"
              placeholder="Pick a player"
              searchable
            />
            <span v-if="fieldErrors.userId" class="error-text">{{ fieldErrors.userId }}</span>
            <span v-else-if="players && playerOptions.length === 0" class="caption">
              No player has given the application {{ neededScopes.join(' and ') }} yet
            </span>
            <span v-if="chatEvents" class="caption webhook-form__warning">
              Chat events stay silent unless that player leads the clan or owns the campaign
            </span>
          </div>
        </div>
      </Transition>

      <Transition name="collapse">
        <div v-if="formError" class="collapsible webhook-form__fold">
          <p class="error-text" role="alert">{{ formError }}</p>
        </div>
      </Transition>
    </form>
    <template #footer>
      <BaseButton @click="emit('close')">Cancel</BaseButton>
      <BaseButton variant="primary" :loading="saving" :disabled="!ready" @click="submit">Create</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.webhook-form,
.webhook-form__group {
  --fold-gap: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--fold-gap);
}

.webhook-form__group {
  --fold-gap: var(--space-xs);
}

.webhook-form__fold {
  --fold-space: var(--fold-gap);
  margin-top: calc(-1 * var(--fold-space));
}

.webhook-form__fold > * {
  padding-top: var(--fold-space);
}

.webhook-form__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.webhook-form__tabs {
  width: fit-content;
}

.webhook-form__warning {
  color: var(--warning);
}
</style>
