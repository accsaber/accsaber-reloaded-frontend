<script setup lang="ts">
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import UserChip from '@/components/domain/UserChip.vue'
import type { GrantScope } from '@/types/api/applications'
import type { PlayerRef } from '@/types/api/common'
import { GRANT_SCOPE_LABELS, isWriteScope } from '@/utils/applications'
import { defineAsyncComponent } from 'vue'

const ViewerBadge = defineAsyncComponent(() => import('@/components/domain/ViewerBadge.vue'))

defineProps<{
  application: { id?: string; name: string; description?: string; iconUrl?: string; owner?: PlayerRef | null }
  scopes: GrantScope[]
  notes?: Partial<Record<GrantScope, string>>
  viewer?: PlayerRef | null
  joined?: boolean
}>()
</script>

<template>
  <div class="consent">
    <div class="consent__pair" :class="{ 'consent__pair--joined': joined }">
      <ApplicationMark :id="application.id" :icon-url="application.iconUrl" class="consent__side" />
      <div class="consent__side">
        <ViewerBadge v-if="viewer" :player="viewer" />
        <span v-else class="consent__blank" />
      </div>
    </div>

    <h1 class="consent__title">{{ application.name || 'Your application' }} wants access to your AccSaber account</h1>
    <p v-if="application.description" class="consent__text">{{ application.description }}</p>
    <p v-if="application.owner" class="consent__owner">
      <span>Made by</span>
      <UserChip :user="application.owner" size="sm" link hide-clan />
    </p>

    <ul class="consent__scopes">
      <li
        v-for="scope in scopes"
        :key="scope"
        class="consent__scope"
        :class="{ 'consent__scope--write': isWriteScope(scope) }"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <template v-if="isWriteScope(scope)">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <path d="M12 9v4M12 17h.01" />
          </template>
          <path v-else d="M20 6 9 17l-5-5" />
        </svg>
        <span>
          {{ GRANT_SCOPE_LABELS[scope] }}
          <span v-if="notes?.[scope]" class="caption consent__note">{{ notes[scope] }}</span>
        </span>
      </li>
    </ul>

    <slot />
  </div>
</template>

<style scoped>
.consent {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.consent__pair {
  --mark-size: 96px;
  display: flex;
  justify-content: center;
  gap: var(--space-2xl);
  transition: gap var(--dur-move) var(--ease-in-out);
}

.consent__pair--joined {
  gap: 0;
}

.consent__side {
  width: var(--mark-size);
  flex-shrink: 0;
}

.consent__blank {
  display: block;
  width: var(--mark-size);
  height: var(--mark-size);
  background: var(--bg-elevated);
  border-radius: var(--radius-avatar);
}

.consent__title {
  text-align: center;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.consent__text {
  margin: 0;
  text-align: center;
  text-wrap: balance;
  font-size: var(--text-body);
  line-height: 1.55;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.consent__owner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  margin: 0;
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.consent__scopes {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  list-style: none;
  font-size: var(--text-body);
  color: var(--text-primary);
  background: var(--bg-base);
  border-radius: var(--radius-card);
}

.consent__scope {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-height: var(--control-h);
}

.consent__scope svg {
  flex-shrink: 0;
  color: var(--text-tertiary);
}

.consent__scope--write,
.consent__scope--write svg {
  color: var(--error);
}

.consent__note {
  display: block;
  color: var(--warning);
}

@media (prefers-reduced-motion: reduce) {
  .consent__pair {
    transition: none;
  }
}
</style>
