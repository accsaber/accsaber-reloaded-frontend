<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import CopyField from '@/components/common/CopyField.vue'
import IconButton from '@/components/common/IconButton.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import ImageUploader from '@/components/common/ImageUploader.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import WebhookList from '@/components/domain/WebhookList.vue'
import { useConfirmAction } from '@/composables/useConfirmAction'
import { usePageMeta } from '@/composables/usePageMeta'
import { useWebhooks } from '@/composables/useWebhooks'
import { useAuthStore } from '@/stores/auth'
import type {
  ApplicationRequest,
  ApplicationResponse,
  GrantScope,
  WebhookKeyResponse,
  WebhookResponse,
} from '@/types/api/applications'
import { STAFF_SCOPE_LABELS } from '@/utils/applications'
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthorizeLink from './developers/AuthorizeLink.vue'
import ConsentPreview from './developers/ConsentPreview.vue'
import SecretReveal from './developers/SecretReveal.vue'

const WebhookForm = defineAsyncComponent(() => import('./developers/WebhookForm.vue'))

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const applicationId = computed(() => String(route.params.applicationId ?? ''))

const application = ref<ApplicationResponse | null>(null)
const signingKey = ref<WebhookKeyResponse | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

const nameDraft = ref('')
const descriptionDraft = ref('')
const newUri = ref('')
const fieldErrors = ref<Record<string, string>>({})
const saveError = ref<string | null>(null)
const secret = ref<string | null>(null)
const linkScopes = ref<GrantScope[]>(['identify'])
const formMounted = ref(false)
const formOpen = ref(false)
const editing = ref<WebhookResponse>()
const { confirmModal, ask } = useConfirmAction()
const { webhooks, webhooksError, clearWebhooks, loadWebhooks } = useWebhooks(
  () => applicationId.value,
  async (id) => (await import('@/api/applications')).getWebhooks(id),
)

usePageMeta({
  title: computed(() => `${application.value?.name ?? 'Application'} | AccSaber`),
  noindex: true,
})

const staffScopes = computed(() =>
  (application.value?.scopes ?? []).map((scope) => STAFF_SCOPE_LABELS[scope] ?? scope).join(', '),
)

async function uploadIcon(file: File) {
  const { uploadApplicationIcon } = await import('@/api/applications')
  showIcon(await uploadApplicationIcon(applicationId.value, file))
}

async function removeIcon() {
  const { removeApplicationIcon } = await import('@/api/applications')
  showIcon(await removeApplicationIcon(applicationId.value))
}

async function loadDeliveries(webhookId: string) {
  const { getWebhookDeliveries } = await import('@/api/applications')
  return getWebhookDeliveries(applicationId.value, webhookId)
}

async function removeWebhook(webhook: WebhookResponse) {
  const { deleteWebhook } = await import('@/api/applications')
  await deleteWebhook(applicationId.value, webhook.id)
}

async function setWebhookActive(webhook: WebhookResponse, active: boolean) {
  const api = await import('@/api/applications')
  return api.setWebhookActive(applicationId.value, webhook.id, active)
}

function openForm(webhook?: WebhookResponse) {
  editing.value = webhook
  formMounted.value = true
  formOpen.value = true
}

function onSaved(saved: WebhookResponse) {
  webhooks.value = webhooks.value.some((webhook) => webhook.id === saved.id)
    ? webhooks.value.map((webhook) => (webhook.id === saved.id ? saved : webhook))
    : [saved, ...webhooks.value]
}

function showIcon(next: ApplicationResponse) {
  if (application.value?.id === next.id) application.value = { ...application.value, iconUrl: next.iconUrl }
}

function show(next: ApplicationResponse) {
  application.value = next
  nameDraft.value = next.name
  descriptionDraft.value = next.description ?? ''
}

async function load(id: string) {
  loading.value = true
  error.value = null
  application.value = null
  try {
    await auth.bootstrap()
    const api = await import('@/api/applications')
    const [mine, key] = await Promise.all([
      api.getMyApplications(),
      api.getWebhookKey().catch(() => null),
      loadWebhooks(id),
    ])
    if (applicationId.value !== id) return
    const found = mine.find((app) => app.id === id)
    if (!found) {
      error.value = 'This application is not one of yours'
      return
    }
    show(found)
    signingKey.value = key
  } catch (err) {
    if (applicationId.value === id) error.value = parseApiError(err, "Couldn't load the application").message
  } finally {
    if (applicationId.value === id) loading.value = false
  }
}

async function save(change: ApplicationRequest): Promise<boolean> {
  const current = application.value
  if (!current) return false
  fieldErrors.value = {}
  saveError.value = null
  try {
    const { updateApplication } = await import('@/api/applications')
    show(await updateApplication(current.id, change))
    return true
  } catch (err) {
    const parsed = parseApiError(err, 'Could not save')
    fieldErrors.value = fieldMessages(parsed)
    if (parsed.fieldErrors.length === 0) saveError.value = parsed.message
    return false
  }
}

function commitName() {
  const name = nameDraft.value.trim()
  if (!name) nameDraft.value = application.value?.name ?? ''
  else if (name !== application.value?.name) void save({ name })
}

function commitDescription() {
  const description = descriptionDraft.value.trim()
  if (description !== (application.value?.description ?? '')) void save({ description })
}

async function addUri() {
  const uri = newUri.value.trim()
  if (!uri || !application.value) return
  if (await save({ redirectUris: [...application.value.redirectUris, uri] })) newUri.value = ''
}

function removeUri(uri: string) {
  if (!application.value) return
  void save({ redirectUris: application.value.redirectUris.filter((other) => other !== uri) })
}

async function setActive(active: boolean) {
  const { setApplicationActive } = await import('@/api/applications')
  show(await setApplicationActive(applicationId.value, active))
  clearWebhooks()
}

function toggleActive(active: boolean) {
  saveError.value = null
  if (active) {
    setActive(true).catch((err) => (saveError.value = parseApiError(err, 'Could not turn it on').message))
    return
  }
  ask({
    title: `Turn off ${application.value?.name}`,
    message: 'Every player is signed out of it and its webhooks are deleted.',
    confirmLabel: 'Turn off',
    destructive: true,
    run: () => setActive(false),
  })
}

function askSecret() {
  const app = application.value
  if (!app) return
  ask({
    title: app.confidential ? 'Make a new secret' : 'Give it a secret',
    message: app.confidential
      ? 'The old secret stops working and every player is signed out of the application.'
      : 'It becomes a confidential application that has to send its secret. This cannot be undone.',
    confirmLabel: 'Make secret',
    destructive: true,
    run: async () => {
      const { rotateApplicationSecret } = await import('@/api/applications')
      const rotated = await rotateApplicationSecret(app.id)
      show(rotated.application)
      secret.value = rotated.secret
    },
  })
}

watch(applicationId, (id) => void load(id), { immediate: true })
</script>

<template>
  <div class="application">
    <IconButton icon="back" label="All applications" @click="router.push({ name: 'developers' })" />

    <div v-if="loading" class="application__layout">
      <div class="application__column">
        <SkeletonLoader height="277px" />
        <SkeletonLoader height="168px" />
        <SkeletonLoader height="376px" />
        <SkeletonLoader height="110px" />
        <SkeletonLoader height="158px" />
      </div>
      <SkeletonLoader height="442px" />
    </div>

    <p v-else-if="error || !application" class="error-text" role="alert">{{ error }}</p>

    <div v-else class="application__layout">
      <div class="application__column">
          <section class="surface-card application__card">
            <h1 class="application__title">
              <span class="application__icon">
                <ApplicationMark :id="application.id" :icon-url="application.iconUrl" />
                <ImageUploader
                  class="application__icon-edit"
                  bare
                  crop
                  label="icon"
                  aspect-ratio="1 / 1"
                  :image-url="application.iconUrl ?? null"
                  :upload-handler="uploadIcon"
                  :remove-handler="removeIcon"
                />
              </span>
              <input
                v-model="nameDraft"
                class="inline-edit application__name"
                maxlength="64"
                aria-label="Name"
                @blur="commitName"
                @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
              />
            </h1>
            <span v-if="fieldErrors.name" class="error-text">{{ fieldErrors.name }}</span>
            <textarea
              v-model="descriptionDraft"
              class="inline-edit application__description"
              maxlength="500"
              placeholder="Description"
              aria-label="Description"
              @blur="commitDescription"
            />
            <span v-if="fieldErrors.description" class="error-text">{{ fieldErrors.description }}</span>

            <div class="application__field">
              <span class="field-label">Client ID</span>
              <CopyField :value="application.id" label="client ID" />
            </div>

            <div class="application__controls">
              <BaseSwitch
              :model-value="application.active"
              label="Active"
              :disabled="!!application.suspendedAt"
              @update:model-value="toggleActive"
            />
              <BaseButton size="sm" :disabled="!application.active" @click="askSecret">
                {{ application.confidential ? 'New secret' : 'Give it a secret' }}
              </BaseButton>
            </div>
            <p v-if="application.suspendedAt" class="error-text">
              Turned off by AccSaber staff{{ application.suspensionReason ? `: ${application.suspensionReason}` : '' }}
            </p>
            <p v-if="staffScopes" class="caption">Granted by AccSaber staff: {{ staffScopes }}</p>
            <p v-if="saveError" class="error-text" role="alert">{{ saveError }}</p>
          </section>

          <section class="surface-card application__card">
            <h2 class="card-title">Redirect URIs</h2>
            <div v-for="uri in application.redirectUris" :key="uri" class="application__uri reveal-host">
              <code>{{ uri }}</code>
              <IconButton class="reveal" :label="`Remove ${uri}`" @click="removeUri(uri)" />
            </div>
            <form
              v-if="application.redirectUris.length < 10"
              class="application__add"
              @submit.prevent="addUri"
            >
              <BaseInput
                v-model="newUri"
                placeholder="https://example.com/callback"
                aria-label="New redirect URI"
                :error="fieldErrors.redirectUris"
              />
              <BaseButton :disabled="!newUri.trim()">Add</BaseButton>
            </form>
          </section>

          <AuthorizeLink
          v-if="application.active"
          v-model="linkScopes"
          :application-id="application.id"
          :redirect-uris="application.redirectUris"
        />

        <WebhookList
          v-if="application.active"
          v-model="webhooks"
          :load-error="webhooksError"
          :load-deliveries="loadDeliveries"
          :remove="removeWebhook"
          :set-active="setWebhookActive"
          :edit="openForm"
        >
          <template #actions="{ full }">
            <BaseButton size="sm" :disabled="full" @click="openForm()">New webhook</BaseButton>
          </template>
        </WebhookList>

          <section v-if="signingKey" class="surface-card application__card">
            <h2 class="card-title">Webhook public key</h2>
            <CopyField :value="signingKey.publicKey" :label="`${signingKey.algorithm} public key`" />
            <p class="caption">
              This key is safe to share. For those developing verification, check <code>X-AccSaber-Signature</code> against
              <code>timestamp.url.body</code> with your webhook URL (as registered) and drop any delivery older than 
              <code>n</code> minutes (5 recommended).
            </p>
          </section>
      </div>
      <ConsentPreview
        :id="application.id"
        class="application__preview"
        :name="nameDraft"
        :description="descriptionDraft"
        :icon-url="application.iconUrl"
        :scopes="linkScopes"
      />
    </div>

    <WebhookForm
      v-if="formMounted && application"
      :open="formOpen"
      :application-id="application.id"
      :staff-scopes="application.scopes"
      :webhook="editing"
      @close="formOpen = false"
      @saved="onSaved"
    />
    <SecretReveal :secret="secret" @done="secret = null" />
    <ConfirmModal v-bind="confirmModal" />
  </div>
</template>

<style scoped>
.application {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
}

.application__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: var(--space-lg);
  align-items: start;
}

.application__column {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  min-width: 0;
}

.application__preview {
  position: sticky;
  top: calc(var(--navbar-height) + var(--space-lg));
}

@media (max-width: 1023px) {
  .application__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .application__preview {
    position: static;
  }
}

.application__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
}

.application__icon {
  position: relative;
  flex-shrink: 0;
}

.application__icon-edit {
  position: absolute;
  right: calc(var(--space-sm) * -1);
  bottom: calc(var(--space-sm) * -1);
}

.application__title {
  --mark-size: 72px;
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.application__name,
.application__description {
  field-sizing: content;
  min-width: 2ch;
  max-width: 100%;
  font: inherit;
  color: inherit;
}

.application__description {
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--text-secondary);
  resize: none;
  align-self: flex-start;
}

.application__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.application__controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.application__uri {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.application__uri code {
  min-width: 0;
  font-family: var(--font-code);
  font-size: var(--text-caption);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.application__add {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
}

.application__add :deep(.base-input) {
  flex: 1;
  min-width: 0;
}
</style>
