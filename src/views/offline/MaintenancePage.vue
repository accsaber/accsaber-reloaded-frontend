<script setup lang="ts">
import logoUrl from '@/assets/logo.png'
import BaseButton from '@/components/common/BaseButton.vue'
import { useNow } from '@/composables/useNow'
import { usePageMeta } from '@/composables/usePageMeta'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useBackendStatusStore } from '@/stores/backendStatus'
import { DISCORD_URL } from '@/utils/constants'
import { computed } from 'vue'
import PracticeRange from './PracticeRange.vue'

const status = useBackendStatusStore()
const reduced = useReducedMotion()

usePageMeta({
  title: 'Under maintenance | AccSaber',
  description: 'AccSaber is briefly down for maintenance.',
})

const now = useNow(500)

const isNetwork = computed(() => status.reason === 'network')
const showRange = computed(() => !reduced.value)

const title = computed(() => (isNetwork.value ? "You're offline" : "We're under maintenance!"))

const lede = computed(() => {
  const base = isNetwork.value
    ? "Seems like your internet dropped. The page reloads by itself when it's back."
    : "We're probably updating something, so the site should be back in a bit. Your scores will show up once it is."
  return showRange.value ? `${base} You can slice some bloqs while you wait!` : base
})

const statusText = computed(() => {
  if (status.recovering) return "We're back! Reloading..."
  if (status.checking || status.nextProbeAt === null) return 'Checking...'
  return `Trying again in ${Math.max(0, Math.ceil((status.nextProbeAt - now.value) / 1000))}s`
})
</script>

<template>
  <div class="offline">
    <div class="offline__inner">
      <img :src="logoUrl" alt="AccSaber" class="offline__logo" />
      <p class="offline__face" aria-hidden="true">:(</p>
      <h1>{{ title }}</h1>
      <p class="offline__lede">{{ lede }}</p>

      <PracticeRange v-if="showRange" class="offline__range" />

      <div class="offline__status">
        <p class="offline__status-text" role="status">{{ statusText }}</p>
        <div class="offline__actions">
          <BaseButton
            variant="primary"
            :loading="status.checking"
            :disabled="status.recovering"
            @click="status.checkNow()"
          >
            Check now
          </BaseButton>
          <BaseButton :href="DISCORD_URL">Discord</BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.offline {
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding: var(--space-xl);
}

.offline__inner {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-md);
}

.offline__logo {
  height: 40px;
  width: auto;
  margin-bottom: var(--space-lg);
}

.offline__face {
  font-size: 5rem;
  font-weight: 600;
  line-height: 1;
  color: var(--text-primary);
}

.offline__lede {
  font-size: var(--text-body);
  line-height: 1.6;
  color: var(--text-secondary);
  max-width: 62ch;
  text-wrap: balance;
}

.offline__range {
  align-self: stretch;
  margin-top: var(--space-sm);
}

.offline__status {
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-md);
  margin-top: var(--space-sm);
}

.offline__status-text {
  font-size: var(--text-body);
  color: var(--text-secondary);
}

.offline__actions {
  display: flex;
  gap: var(--space-sm);
}

@media (max-width: 767px) {
  .offline {
    align-items: flex-start;
    padding: var(--space-md);
    padding-top: var(--space-2xl);
  }
}
</style>
