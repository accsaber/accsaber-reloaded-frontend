<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import RewardList from '@/components/domain/RewardList.vue'
import { useAuthStore } from '@/stores/auth'
import type { MilestoneRewardResponse } from '@/types/api/milestones'
import { computed, nextTick, ref } from 'vue'

const authStore = useAuthStore()

const code = ref('')
const redeeming = ref(false)
const error = ref('')
const rewards = ref<MilestoneRewardResponse[]>([])
const newestLinkId = ref<string>()

const inventoryHref = computed(() => {
  const query = newestLinkId.value ? `inventoryHighlight=${newestLinkId.value}` : 'tab=inventory'
  return `/players/${authStore.userId}?${query}`
})

async function findNewestLink(userId: string) {
  const { getUserInventory } = await import('@/api/items')
  const page = await getUserInventory(userId, { page: 0, size: 1, sort: 'awardedAt,desc' })
  return page.content[0]?.linkId
}

async function redeem() {
  if (redeeming.value || !code.value.trim() || !authStore.userId) return
  redeeming.value = true
  error.value = ''
  try {
    const { redeemCode } = await import('@/api/items')
    const granted = await redeemCode(code.value)
    newestLinkId.value = await findNewestLink(authStore.userId).catch(() => undefined)
    rewards.value = granted
    code.value = ''
  } catch (err) {
    const parsed = parseApiError(err, "Couldn't redeem this code.")
    rewards.value = []
    error.value = fieldMessages(parsed).code ?? parsed.message
  } finally {
    redeeming.value = false
  }
}

async function redeemOnPaste(event: Event) {
  if ((event as InputEvent).inputType !== 'insertFromPaste') return
  await nextTick()
  await redeem()
}
</script>

<template>
  <section class="settings-card">
    <header class="settings-card__header">
      <h2 class="settings-card__title">Redeem Code</h2>
    </header>

    <div class="redeem">
      <form class="redeem__form" @submit.prevent="redeem">
        <BaseInput
          v-model="code"
          aria-label="Code"
          placeholder="Paste or type a code"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          enterkeyhint="go"
          :readonly="redeeming"
          @input="redeemOnPaste"
        />
        <BaseButton type="submit" variant="primary" :loading="redeeming" :disabled="!code.trim()">Redeem</BaseButton>
      </form>

      <Transition name="collapse">
        <div v-if="error" class="collapsible">
          <p class="error-text redeem__result" role="alert">{{ error }}</p>
        </div>
      </Transition>

      <Transition name="collapse">
        <div v-if="rewards.length" class="collapsible">
          <div class="redeem__result redeem__rewards" role="status">
            <RewardList :rewards="rewards" label="New Item" ceremonial />
            <BaseButton :href="inventoryHref">Go to Inventory</BaseButton>
          </div>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.redeem__form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-sm);
}

.redeem__result {
  padding-top: var(--space-md);
}

.redeem__rewards {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-md);
}
</style>
