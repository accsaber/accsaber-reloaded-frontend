<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import ConsentCard from '@/components/domain/ConsentCard.vue'
import { useAuthStore } from '@/stores/auth'
import type { GrantScope } from '@/types/api/applications'

defineProps<{ id?: string; name: string; description: string; iconUrl?: string; scopes?: GrantScope[] }>()

const auth = useAuthStore()
</script>

<template>
  <div class="consent-preview" inert aria-hidden="true">
    <ConsentCard
      :application="{ id, name: name.trim(), description: description.trim(), iconUrl, owner: auth.authMe?.player }"
      :scopes="scopes ?? ['identify']"
      :viewer="auth.authMe?.player"
    >
      <div class="consent-preview__actions">
        <BaseButton>Deny</BaseButton>
        <BaseButton variant="primary">Approve</BaseButton>
      </div>
    </ConsentCard>
  </div>
</template>

<style scoped>
.consent-preview {
  padding: var(--space-lg);
  background: var(--bg-surface);
  border-radius: var(--radius-card);
}

.consent-preview__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}
</style>
