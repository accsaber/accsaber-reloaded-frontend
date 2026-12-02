<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import SwapList from '@/components/common/SwapList.vue'
import ApplicationMark from '@/components/domain/ApplicationMark.vue'
import { useConfirmAction } from '@/composables/useConfirmAction'
import type { AuthorizedApplicationResponse } from '@/types/api/applications'
import { scopeLabels } from '@/utils/applications'
import { formatShortDate } from '@/utils/formatters'
import { knownCount, rememberCount } from '@/utils/knownCount'
import { onMounted, ref } from 'vue'

const COUNT_KEY = 'authorized-apps'

const apps = ref<AuthorizedApplicationResponse[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const { confirmModal, ask } = useConfirmAction()

onMounted(async () => {
  try {
    const { getAuthorizedApplications } = await import('@/api/applications')
    apps.value = await getAuthorizedApplications()
    rememberCount(COUNT_KEY, apps.value.length)
  } catch {
    error.value = "Couldn't load your applications."
  } finally {
    loading.value = false
  }
})

function askRemove(entry: AuthorizedApplicationResponse) {
  ask({
    title: `Remove ${entry.application.name}`,
    message: 'It gets signed out of your account and loses all access.',
    confirmLabel: 'Remove access',
    destructive: true,
    run: async () => {
      const { revokeApplication } = await import('@/api/applications')
      await revokeApplication(entry.application.id)
      apps.value = apps.value.filter((other) => other !== entry)
      rememberCount(COUNT_KEY, apps.value.length)
    },
  })
}
</script>

<template>
  <section v-if="loading ? knownCount(COUNT_KEY, 0) > 0 : apps.length > 0 || error" class="settings-card">
    <header class="settings-card__header">
      <h2 class="settings-card__title">Applications with access</h2>
    </header>

    <SwapList
      class="authorized-apps"
      :items="apps"
      :item-key="(entry) => entry.application.id"
      :loading="loading"
      :placeholders="knownCount(COUNT_KEY, 1)"
    >
      <template #placeholder>
        <SkeletonLoader class="placeholder" height="40px" />
      </template>
      <template #default="{ item, swap }">
        <div class="authorized-app" v-bind="swap">
          <ApplicationMark :id="item.application.id" :icon-url="item.application.iconUrl" />
          <div class="authorized-app__info">
            <span class="settings-row__title">{{ item.application.name }}</span>
            <span class="caption">
              {{ scopeLabels(item.scopes) }}, since {{ formatShortDate(item.authorizedAt) }}
            </span>
          </div>
          <BaseButton size="sm" variant="destructive" @click="askRemove(item)">Remove</BaseButton>
        </div>
      </template>
    </SwapList>

    <p v-if="error" class="settings-card__error">{{ error }}</p>
    <ConfirmModal v-bind="confirmModal" />
  </section>
</template>

<style scoped>
.authorized-apps {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.authorized-app {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-height: 40px;
}

.authorized-app__info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
</style>
