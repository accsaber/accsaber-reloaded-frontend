<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseSelect from '@/components/common/BaseSelect.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import BaseTabs from '@/components/common/BaseTabs.vue'
import IconButton from '@/components/common/IconButton.vue'
import UserPicker from '@/components/domain/UserPicker.vue'
import type {
  AuthorizedPlayerResponse,
  StaffScope,
  WebhookFormat,
  WebhookResponse,
  WebhookTargetType,
} from '@/types/api/applications'
import {
  eventAllows,
  targetLabel,
  WEBHOOK_EVENTS,
  type NamedTarget,
  type WebhookEventRule,
} from '@/utils/webhookEvents'
import { PHONE_MEDIA_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { computed, nextTick, ref, watch } from 'vue'
import CodeChecks from '@/components/domain/CodeChecks.vue'
import TargetSearch from './TargetSearch.vue'

type Reach = 'site' | 'targets'

const OWN_NOTIFICATIONS = 'notification.created'

const FORMATS = [
  { key: 'json', label: 'JSON' },
  { key: 'discord', label: 'Discord message' },
]

const REACHES: { key: Reach; label: string }[] = [
  { key: 'site', label: 'Whole site' },
  { key: 'targets', label: 'Specific targets' },
]

const TARGETS: { key: WebhookTargetType; label: string }[] = [
  { key: 'player', label: 'Player' },
  { key: 'clan', label: 'Clan' },
  { key: 'campaign', label: 'Campaign' },
  { key: 'map', label: 'Map' },
]

const TARGET_TYPES = TARGETS.map(({ key }) => key)
const TARGET_LABELS = Object.fromEntries(TARGETS.map(({ key, label }) => [key, label]))

const props = defineProps<{
  open: boolean
  applicationId: string
  staffScopes: StaffScope[]
  webhook?: WebhookResponse
}>()

const emit = defineEmits<{ close: []; saved: [webhook: WebhookResponse] }>()

const url = ref('')
const format = ref<WebhookFormat>('json')
const reach = ref<Reach>('site')
const searchType = ref<WebhookTargetType>('player')
const targets = ref<NamedTarget[]>([])
const playerId = ref<string | null>(null)
const picked = ref<string[]>([])
const userId = ref('')
const hideDisabled = ref(false)
const phone = useMediaQuery(PHONE_MEDIA_QUERY)
const players = ref<AuthorizedPlayerResponse[] | null>(null)
const playersError = ref<string | null>(null)
const saving = ref(false)
const formError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})

const events = computed(() =>
  WEBHOOK_EVENTS.filter(
    (event) => !event.staff || props.staffScopes.includes(event.staff) || props.webhook?.events.includes(event.name),
  ),
)
const chosen = computed(() => events.value.filter((event) => picked.value.includes(event.name)))
const ownNotifications = computed(() => picked.value.includes(OWN_NOTIFICATIONS))
const heldTypes = computed(() =>
  TARGET_TYPES.filter(
    (type) => (type === 'player' && ownNotifications.value) || targets.value.some((target) => target.type === type),
  ),
)
const openTypes = computed(() => {
  if (reach.value === 'site') return []
  return heldTypes.value.length ? heldTypes.value : TARGET_TYPES
})
const eventOptions = computed(() =>
  events.value.map((event) => {
    const fits = eventFits(event)
    return {
      value: event.name,
      disabled: !fits && !picked.value.includes(event.name),
      hint: fits ? undefined : offReason(event),
    }
  }),
)

const neededScopes = computed(() => chosen.value.flatMap((event) => (event.grant ? [event.grant] : [])))
const chatEvents = computed(() => chosen.value.some((event) => event.grant && event.name.endsWith('chat.message')))
const authorizedPlayers = computed(() => {
  const able = (players.value ?? [])
    .filter((entry) => neededScopes.value.every((scope) => entry.scopes.includes(scope)))
    .map((entry) => entry.player)
  const granter = props.webhook?.grantedBy
  return granter && !able.some((player) => player.id === granter.id) ? [granter, ...able] : able
})
const playerOptions = computed(() => authorizedPlayers.value.map(({ id, name }) => ({ value: id, label: name })))
const authorizer = computed(() => authorizedPlayers.value.find((player) => player.id === userId.value))
const listedTargets = computed<NamedTarget[]>(() => {
  const player = ownNotifications.value && authorizer.value
  if (!player) return targets.value
  return [{ type: 'player', id: player.id, player }, ...targets.value.filter((target) => !isAuthorizer(target))]
})

const blockedReach = computed(() =>
  REACHES.filter(({ key }) => chosen.value.some((event) => blocksReach(event, key))),
)
const blockedNotes = computed(() => [
  ...blockedReach.value.map(({ key, label }) => {
    const cause = chosen.value.filter((event) => blocksReach(event, key)).map((event) => event.name)
    return `${label} is off because of ${cause.join(', ')}`
  }),
  ...(ownNotifications.value ? [`${TARGET_LABELS.player} is off because of ${OWN_NOTIFICATIONS}`] : []),
])
const conflict = computed(() => {
  if (reach.value === 'site' || chosen.value.length === 0) return ''
  const strandedEvents = chosen.value.filter((event) => !eventFits(event)).map((event) => event.name)
  if (strandedEvents.length) return `No picked target works with ${strandedEvents.join(', ')}`
  const strandedTypes = heldTypes.value.filter((type) => !chosen.value.some((event) => event.targets.includes(type)))
  if (strandedTypes.length) return `No picked event works with a ${strandedTypes.join(' or ')}`
  const otherPlayer = targets.value.some((target) => target.type === 'player' && !isAuthorizer(target))
  return ownNotifications.value && authorizer.value && otherPlayer
    ? `${OWN_NOTIFICATIONS} only works with the player who authorized the application`
    : ''
})
const footerNote = computed(() => conflict.value || formError.value)
const ready = computed(
  () =>
    !!url.value.trim() &&
    picked.value.length > 0 &&
    (reach.value === 'site' || listedTargets.value.length > 0) &&
    !conflict.value &&
    (neededScopes.value.length === 0 || !!authorizer.value),
)

function eventFits(event: WebhookEventRule): boolean {
  return (reach.value === 'targets' && event.name === OWN_NOTIFICATIONS) || eventAllows(event, openTypes.value)
}

function offReason(event: WebhookEventRule): string {
  return event.targets.length ? `needs a ${event.targets.join(' or ')}` : 'whole site only'
}

function blocksReach(event: WebhookEventRule, key: Reach): boolean {
  return key === 'site' ? !event.siteWide : event.targets.length === 0
}

function isAuthorizer(target: NamedTarget): boolean {
  return target.type === 'player' && target.id === userId.value
}

function isSame(a: NamedTarget, b: NamedTarget): boolean {
  return a.type === b.type && a.id === b.id
}

function addTarget(target: NamedTarget) {
  if (!listedTargets.value.some((other) => isSame(other, target))) targets.value = [target, ...targets.value]
}

function removeTarget(target: NamedTarget) {
  targets.value = targets.value.filter((other) => !isSame(other, target))
}

async function addPlayer(user: { userId: string; userName: string } | null) {
  if (!user) return
  addTarget({ type: 'player', id: user.userId, player: { name: user.userName } })
  await nextTick()
  playerId.value = null
}

watch(ownNotifications, (own) => {
  if (own && searchType.value === 'player') searchType.value = 'clan'
})

watch(
  () => props.open && neededScopes.value.length > 0,
  async (needed) => {
    if (!needed || players.value) return
    playersError.value = null
    try {
      const { getApplicationPlayers } = await import('@/api/applications')
      players.value = (await getApplicationPlayers(props.applicationId, { size: 100 })).content
    } catch (err) {
      playersError.value = parseApiError(err, "Couldn't load the players").message
    }
  },
)

let session = 0

watch(
  () => props.open,
  (open) => {
    if (!open) return
    session++
    const webhook = props.webhook
    url.value = webhook?.url ?? ''
    format.value = webhook?.format ?? 'json'
    picked.value = [...(webhook?.events ?? [])]
    targets.value = [...(webhook?.targets ?? [])]
    reach.value = webhook?.targets.length ? 'targets' : 'site'
    searchType.value = 'player'
    userId.value = webhook?.grantedBy?.id ?? ''
    saving.value = false
    formError.value = null
    fieldErrors.value = {}
  },
  { immediate: true },
)

async function submit() {
  if (!ready.value || saving.value) return
  const current = session
  const webhook = props.webhook
  saving.value = true
  formError.value = null
  fieldErrors.value = {}
  const request = {
    url: url.value.trim(),
    format: format.value,
    events: picked.value,
    targets: reach.value === 'site' ? [] : listedTargets.value.map(({ type, id }) => ({ type, id })),
    userId: neededScopes.value.length > 0 ? userId.value : undefined,
  }
  try {
    const { createWebhook, updateWebhook } = await import('@/api/applications')
    const saved = await (webhook
      ? updateWebhook(props.applicationId, webhook.id, request)
      : createWebhook(props.applicationId, request))
    emit('saved', saved)
    if (current === session) emit('close')
  } catch (err) {
    if (current !== session) return
    const parsed = parseApiError(err, 'Could not save the webhook')
    fieldErrors.value = fieldMessages(parsed)
    if (parsed.status === 403 && request.userId) fieldErrors.value = { userId: parsed.message }
    else if (parsed.fieldErrors.length === 0) formError.value = parsed.message
  } finally {
    if (current === session) saving.value = false
  }
}
</script>

<template>
  <BaseModal :open="open" :title="webhook ? 'Edit webhook' : 'New webhook'" max-width="640px" @close="emit('close')">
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
          v-model="reach"
          class="webhook-form__tabs"
          :tabs="REACHES"
          :disabled-keys="blockedReach.map(({ key }) => key)"
          variant="segmented"
          label="Events about"
        />
        <Transition name="collapse">
          <div v-if="reach === 'targets'" class="collapsible webhook-form__fold">
            <div class="webhook-form__group">
              <BaseTabs
                v-model="searchType"
                class="webhook-form__tabs"
                :tabs="TARGETS"
                :disabled-keys="ownNotifications ? ['player'] : []"
                :columns="phone ? 4 : undefined"
                variant="segmented"
                label="Target type"
              />
              <UserPicker v-if="searchType === 'player'" v-model="playerId" @select="addPlayer" />
              <TargetSearch v-else :key="searchType" :type="searchType" @pick="addTarget" />
              <p v-if="listedTargets.length === 0" class="caption">Add at least one target</p>
              <ul v-else class="webhook-form__targets">
                <li v-for="target in listedTargets" :key="`${target.type}:${target.id}`" class="webhook-form__target">
                  <span class="webhook-form__name">{{ targetLabel(target) }}</span>
                  <span class="caption">{{ TARGET_LABELS[target.type] }}</span>
                  <IconButton
                    :label="`Remove ${targetLabel(target)}`"
                    :disabled="ownNotifications && isAuthorizer(target)"
                    @click="removeTarget(target)"
                  />
                </li>
              </ul>
              <span v-if="fieldErrors.targets" class="error-text">{{ fieldErrors.targets }}</span>
            </div>
          </div>
        </Transition>
      </div>

      <CodeChecks v-model="picked" legend="Events" :options="eventOptions" :hide-disabled="hideDisabled" />
      <Transition name="collapse">
        <div v-if="fieldErrors.events" class="collapsible webhook-form__fold">
          <span class="error-text">{{ fieldErrors.events }}</span>
        </div>
      </Transition>
      <Transition name="collapse">
        <div v-if="blockedNotes.length > 0" class="collapsible webhook-form__fold">
          <div class="webhook-form__group">
            <span v-for="note in blockedNotes" :key="note" class="caption">{{ note }}</span>
          </div>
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
            <span v-else-if="playersError" class="error-text">{{ playersError }}</span>
            <span v-else-if="players && playerOptions.length === 0" class="caption">
              No player has given the application {{ neededScopes.join(' and ') }} yet
            </span>
            <span v-if="chatEvents" class="caption webhook-form__warning">
              Chat events stay silent unless that player leads the clan or owns the campaign
            </span>
          </div>
        </div>
      </Transition>
    </form>
    <template #footer>
      <Transition name="fade">
        <span v-if="footerNote" class="error-text webhook-form__note" role="alert">{{ footerNote }}</span>
      </Transition>
      <BaseButton @click="emit('close')">Cancel</BaseButton>
      <BaseButton variant="primary" :loading="saving" :disabled="!ready" @click="submit">
        {{ webhook ? 'Save' : 'Create' }}
      </BaseButton>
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

.webhook-form__targets {
  max-height: calc(var(--control-h) * 5.5);
  overflow-y: auto;
  list-style: none;
}

.webhook-form__target {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  height: var(--control-h);
  padding-right: var(--space-sm);
  overflow: hidden;
}

.webhook-form__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.webhook-form__note {
  flex: 1;
  align-self: center;
  min-width: 0;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.webhook-form__warning {
  color: var(--warning);
}
</style>
