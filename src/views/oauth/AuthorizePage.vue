<script setup lang="ts">
import { parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import ConsentCard from '@/components/domain/ConsentCard.vue'
import PseudoLoginModal from '@/components/domain/PseudoLoginModal.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { useAuthStore } from '@/stores/auth'
import type { ApplicationResponse, GrantScope } from '@/types/api/applications'
import { isGrantScope } from '@/utils/applications'
import { hasClanRole } from '@/utils/clans'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

usePageMeta({ title: 'Authorize an application | AccSaber', noindex: true })

const ARM_DELAY_MS = 1000

const route = useRoute()
const auth = useAuthStore()

function param(name: string): string {
  const value = route.query[name]
  return typeof value === 'string' ? value : ''
}

const clientId = param('client_id')
const redirectUri = param('redirect_uri')
const state = param('state')
const codeChallenge = param('code_challenge')
const challengeMethod = param('code_challenge_method')
const requested = [...new Set(param('scope').split(/\s+/).filter(Boolean))]

const application = ref<ApplicationResponse | null>(null)
const loading = ref(true)
const blocked = ref<string | null>(null)
const retryable = ref(false)
const ownsCampaign = ref(true)
const alreadyGranted = ref(false)
const approving = ref(false)
const approveError = ref<string | null>(null)
const leaving = ref(false)
const joined = ref(false)
const card = ref<HTMLElement | null>(null)
const loginOpen = ref(false)
const armed = ref(false)

const scopes = computed(() => requested.filter(isGrantScope))
const returnHost = computed(() => {
  try {
    return new URL(redirectUri).host
  } catch {
    return ''
  }
})

const notes = computed<Partial<Record<GrantScope, string>>>(() => {
  if (!auth.isLoggedIn) return {}
  const clan = hasClanRole(auth.authMe?.clanRole, 'commander')
    ? undefined
    : 'Only works for clan commanders and founders'
  const campaign = ownsCampaign.value ? undefined : 'Only works for campaigns you own'
  return {
    'clans.chat.read': clan,
    'clans.chat.write': clan,
    'campaigns.chat.read': campaign,
    'campaigns.chat.write': campaign,
  }
})

function goBack(params: Record<string, string>) {
  leaving.value = true
  const url = new URL(redirectUri)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  if (state) url.searchParams.set('state', state)
  window.location.assign(url.toString())
}

function requestProblem(): string | null {
  if (!/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) return 'invalid_request'
  if (challengeMethod && challengeMethod !== 'S256') return 'invalid_request'
  if (requested.length === 0 || scopes.value.length !== requested.length) return 'invalid_scope'
  return null
}

async function loadApplication() {
  loading.value = true
  blocked.value = null
  retryable.value = false
  try {
    const [{ getApplication }] = await Promise.all([import('@/api/applications'), auth.bootstrap()])
    const found = await getApplication(clientId)
    if (!found.redirectUris.includes(redirectUri)) {
      blocked.value = 'This link sends you to an address the application did not register'
      return
    }
    application.value = found
    setTimeout(() => (armed.value = true), ARM_DELAY_MS)
    const problem = requestProblem()
    if (problem) goBack({ error: problem })
  } catch (err) {
    const { status } = parseApiError(err)
    retryable.value = status !== 404 && status !== 400
    blocked.value = retryable.value
      ? 'The application could not be loaded'
      : 'This application does not exist or is turned off'
  } finally {
    loading.value = false
  }
}

async function loadViewerContext() {
  const userId = auth.userId
  if (!auth.isLoggedIn || !userId || !application.value) return
  const id = application.value.id
  const wantsCampaignChat = scopes.value.some((scope) => scope.startsWith('campaigns.chat'))
  const [{ getAuthorizedApplications }, { getCampaigns }] = await Promise.all([
    import('@/api/applications'),
    import('@/api/campaigns'),
  ])
  const [granted, campaigns] = await Promise.all([
    getAuthorizedApplications().catch(() => []),
    wantsCampaignChat ? getCampaigns({ creatorId: userId, size: 1 }).catch(() => null) : null,
  ])
  if (auth.userId !== userId) return
  const held = granted.find((entry) => entry.application.id === id)?.scopes ?? []
  alreadyGranted.value = scopes.value.every((scope) => held.includes(scope))
  ownsCampaign.value = !campaigns || campaigns.totalElements > 0
}

async function join() {
  if (prefersReducedMotion() || !card.value) return
  joined.value = true
  const travel = parseFloat(getComputedStyle(card.value).getPropertyValue('--dur-move'))
  await new Promise((resolve) => setTimeout(resolve, travel))
}

async function approve() {
  if (!application.value || approving.value) return
  approving.value = true
  approveError.value = null
  try {
    const { authorizeApplication } = await import('@/api/applications')
    const { code } = await authorizeApplication({
      applicationId: application.value.id,
      redirectUri,
      scopes: scopes.value,
      codeChallenge,
    })
    await join()
    goBack({ code })
  } catch (err) {
    const parsed = parseApiError(err, 'That did not go through, try again')
    if (parsed.status === 401) loginOpen.value = true
    else approveError.value = parsed.message
    approving.value = false
  }
}

void loadApplication()

watch([() => auth.isLoggedIn, application], () => void loadViewerContext())
</script>

<template>
  <div class="authorize">
    <div ref="card" class="authorize__card surface-card">
      <template v-if="loading || (leaving && !joined)">
        <SkeletonLoader class="authorize__ghost-pair" height="96px" width="240px" />
        <SkeletonLoader height="84px" />
        <SkeletonLoader variant="text" :lines="2" />
        <SkeletonLoader height="28px" width="45%" />
        <SkeletonLoader variant="text" :lines="3" />
        <SkeletonLoader height="var(--control-h)" />
      </template>

      <template v-else-if="blocked || !application">
        <h1>This link does not work</h1>
        <p class="authorize__text" role="alert">{{ blocked }}</p>
        <BaseButton v-if="retryable" class="authorize__retry" @click="loadApplication">Try again</BaseButton>
      </template>

      <ConsentCard
        v-else
        :application="application"
        :scopes="scopes"
        :notes="notes"
        :viewer="auth.authMe?.player"
        :joined="joined"
      >
        <p v-if="alreadyGranted" class="caption">You already gave it this access</p>
        <p v-if="approveError" class="error-text" role="alert">{{ approveError }}</p>

        <div class="authorize__actions">
          <BaseButton :disabled="approving" @click="goBack({ error: 'access_denied' })">Deny</BaseButton>
          <BaseButton
            v-if="auth.isLoggedIn"
            variant="primary"
            :loading="approving"
            :disabled="!armed"
            @click="approve"
          >
            Approve
          </BaseButton>
          <BaseButton v-else variant="primary" @click="loginOpen = true">Log in to approve</BaseButton>
        </div>
        <p class="caption">Either button takes you back to {{ returnHost }}</p>
      </ConsentCard>
    </div>

    <PseudoLoginModal v-if="!auth.isLoggedIn" :open="loginOpen" @close="loginOpen = false" />
  </div>
</template>

<style scoped>
.authorize {
  display: flex;
  justify-content: center;
  padding: var(--space-xl) 0;
}

.authorize__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  width: 100%;
  max-width: 520px;
  padding: var(--space-xl);
}

.authorize__text {
  margin: 0;
  font-size: var(--text-body);
  line-height: 1.55;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.authorize__ghost-pair {
  align-self: center;
}

.authorize__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.authorize__retry {
  align-self: flex-start;
}

@media (max-width: 480px) {
  .authorize__card {
    padding: var(--space-lg);
  }
}
</style>
