<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import BaseSwitch from '@/components/common/BaseSwitch.vue'
import BaseTextarea from '@/components/common/BaseTextarea.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import PseudoLoginModal from '@/components/domain/PseudoLoginModal.vue'
import RulesButton from '@/components/domain/RulesButton.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { useAuthStore } from '@/stores/auth'
import type { ApplicationResponse } from '@/types/api/applications'
import type { Rule } from '@/types/display'
import { knownCount, rememberCount } from '@/utils/knownCount'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ConsentPreview from './developers/ConsentPreview.vue'
import SecretReveal from './developers/SecretReveal.vue'

usePageMeta({
  title: 'Developers | AccSaber',
  description: 'Register applications that use AccSaber for a player.',
})

const MAX_ACTIVE = 5
const COUNT_KEY = 'my-applications'
const APPLICATION_RULES: Rule[] = [
  {
    title: 'Ask Only for What You Use',
    text: 'Request the scopes your application needs and nothing more.',
  },
  {
    title: 'No Impersonation',
    text: 'Do not pass your application off as AccSaber, as staff, or as another application.',
  },
  {
    title: 'Keep Artwork Clean',
    text: 'No NSFW or questionable imagery in application icons, names, or descriptions.',
  },
  {
    title: 'No AI',
    text: 'No AI-generated icons.',
  },
  {
    title: 'No Spam',
    text: 'Do not flood chats, comments, notifications, or the API.',
  },
  {
    title: 'No Harassment',
    text: 'Do not use an application to target, track, or shame other players.',
  },
]

const auth = useAuthStore()
const router = useRouter()

const booted = ref(false)
const apps = ref<ApplicationResponse[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const loginOpen = ref(false)

const formOpen = ref(false)
const name = ref('')
const description = ref('')
const redirectUris = ref('')
const confidential = ref(true)
const saving = ref(false)
const formError = ref<string | null>(null)
const fieldErrors = ref<Record<string, string>>({})
const secret = ref<string | null>(null)
const createdId = ref<string | null>(null)

const activeCount = computed(() => apps.value.filter((app) => app.active).length)

async function load() {
  loading.value = true
  error.value = null
  try {
    const { getMyApplications } = await import('@/api/applications')
    apps.value = await getMyApplications()
    rememberCount(COUNT_KEY, apps.value.length)
  } catch (err) {
    error.value = parseApiError(err, "Couldn't load your applications").message
  } finally {
    loading.value = false
  }
}

async function create() {
  if (saving.value) return
  saving.value = true
  formError.value = null
  fieldErrors.value = {}
  try {
    const { createApplication } = await import('@/api/applications')
    const created = await createApplication({
      name: name.value.trim(),
      description: description.value.trim() || undefined,
      redirectUris: redirectUris.value.split(/\s+/).filter(Boolean),
      confidential: confidential.value,
    })
    formOpen.value = false
    createdId.value = created.application.id
    if (created.secret) secret.value = created.secret
    else openCreated()
  } catch (err) {
    const parsed = parseApiError(err, 'Could not create the application')
    fieldErrors.value = fieldMessages(parsed)
    if (parsed.fieldErrors.length === 0) formError.value = parsed.message
  } finally {
    saving.value = false
  }
}

function openCreated() {
  secret.value = null
  void router.push({ name: 'developer-application', params: { applicationId: createdId.value! } })
}

void auth.bootstrap().then(() => (booted.value = true))

watch(
  () => booted.value && auth.isLoggedIn,
  (ready) => {
    if (ready) void load()
  },
  { immediate: true },
)
</script>

<template>
  <div class="developers">
    <header class="developers__head">
      <h1>Developers</h1>
      <template v-if="booted && auth.isLoggedIn">
        <span class="caption developers__count">{{ activeCount }} of {{ MAX_ACTIVE }} active</span>
        <RulesButton
          title="Application Rules"
          lead="Applications act for real players. Keep yours within these rules:"
          :rules="APPLICATION_RULES"
          note="By creating an application, you agree to these rules. Breaking them results in an automatic, indefinite suspension from every AccSaber feature."
        />
        <BaseButton variant="primary" :disabled="loading || activeCount >= MAX_ACTIVE" @click="formOpen = true">
          New application
        </BaseButton>
      </template>
    </header>

    <EmptyState
      v-if="booted && !auth.isLoggedIn"
      message="Log in to register an application"
      action-label="Log in"
      @action="loginOpen = true"
    />

    <template v-else>
      <SwapList
        class="developers__list"
        :items="apps"
        :item-key="(app) => app.id"
        :loading="loading"
        :placeholders="knownCount(COUNT_KEY, 2)"
      >
        <template #placeholder>
          <SkeletonLoader class="placeholder" height="72px" />
        </template>
        <template #default="{ item, swap }">
          <RouterLink
            class="surface-card developers__app"
            v-bind="swap"
            :to="{ name: 'developer-application', params: { applicationId: item.id } }"
          >
            <ApplicationMark :id="item.id" :icon-url="item.iconUrl" />
            <span class="developers__app-text">
              <span class="card-title">{{ item.name }}</span>
              <span class="caption developers__description">
                {{ item.active ? item.description || 'No description' : 'Turned off' }}
              </span>
            </span>
          </RouterLink>
        </template>
      </SwapList>

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
      <p v-else-if="!loading && apps.length === 0" class="caption">You have no applications yet</p>
    </template>

    <BaseModal :open="formOpen" title="New application" max-width="960px" @close="formOpen = false">
      <div class="developers__create">
        <form class="developers__form" @submit.prevent="create">
          <BaseInput v-model="name" label="Name" maxlength="64" required :error="fieldErrors.name" />
          <BaseTextarea
            v-model="description"
            label="Description"
            :maxlength="500"
            :rows="3"
            :error="fieldErrors.description"
          />
          <BaseTextarea
            v-model="redirectUris"
            label="Redirect URIs, one per line"
            :rows="3"
            placeholder="https://example.com/callback"
            :error="fieldErrors.redirectUris"
          />
          <BaseSwitch v-model="confidential" label="It runs on a server that can keep a secret" />
          <p v-if="formError" class="error-text" role="alert">{{ formError }}</p>
        </form>
        <ConsentPreview :name="name" :description="description" />
      </div>
      <template #footer>
        <BaseButton @click="formOpen = false">Cancel</BaseButton>
        <BaseButton variant="primary" :loading="saving" :disabled="!name.trim()" @click="create">Create</BaseButton>
      </template>
    </BaseModal>

    <SecretReveal :secret="secret" @done="openCreated" />
    <PseudoLoginModal v-if="!auth.isLoggedIn" :open="loginOpen" @close="loginOpen = false" />
  </div>
</template>

<style scoped>
.developers {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
}

.developers__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
}

.developers__count {
  margin-left: auto;
}

.developers__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.developers__app {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-height: 72px;
  color: inherit;
  text-decoration: none;
  transition: background-color var(--dur-fast) var(--ease-out);
}

.developers__app:hover {
  background: var(--bg-elevated);
}

.developers__app-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.developers__create {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-lg);
  align-items: start;
}

@media (max-width: 767px) {
  .developers__create {
    grid-template-columns: minmax(0, 1fr);
  }
}

.developers__description {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.developers__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
</style>
