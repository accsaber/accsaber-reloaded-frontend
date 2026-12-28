<script setup lang="ts">
import BaseSelect from '@/components/common/BaseSelect.vue'
import CopyField from '@/components/common/CopyField.vue'
import type { GrantScope } from '@/types/api/applications'
import { GRANT_SCOPE_LABELS } from '@/utils/applications'
import { computed, ref, watch } from 'vue'
import CodeChecks from '@/components/domain/CodeChecks.vue'

const SCOPES = Object.keys(GRANT_SCOPE_LABELS).map((value) => ({ value }))

const props = defineProps<{ applicationId: string; redirectUris: string[] }>()
const scopes = defineModel<GrantScope[]>({ required: true })

const redirectUri = ref(props.redirectUris[0] ?? '')
const uriOptions = computed(() => props.redirectUris.map((uri) => ({ value: uri, label: uri })))

const link = computed(() => {
  if (!redirectUri.value || scopes.value.length === 0) return ''
  const url = new URL('/oauth/authorize', window.location.origin)
  url.searchParams.set('client_id', props.applicationId)
  url.searchParams.set('redirect_uri', redirectUri.value)
  url.searchParams.set('scope', scopes.value.join(' '))
  return `${url}&code_challenge=YOUR_CODE_CHALLENGE`
})

watch(
  () => props.redirectUris,
  (uris) => {
    if (!uris.includes(redirectUri.value)) redirectUri.value = uris[0] ?? ''
  },
)
</script>

<template>
  <section class="surface-card authorize-link">
    <h2 class="card-title">Authorize link</h2>
    <CodeChecks v-model="scopes" legend="Scopes" :options="SCOPES" />
    <BaseSelect v-if="redirectUris.length > 1" v-model="redirectUri" :options="uriOptions" label="Redirect URI" />
    <CopyField v-if="link" :value="link" label="authorize link" />
    <p v-else class="caption">
      {{ redirectUris.length === 0 ? 'Add a redirect URI first' : 'Pick at least one scope' }}
    </p>
  </section>
</template>

<style scoped>
.authorize-link {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
}
</style>
