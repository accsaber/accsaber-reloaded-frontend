<script setup lang="ts">
import { fieldMessages, parseApiError } from '@/api/client'
import { createRedeemCode, getAdminItems, updateRedeemCode } from '@/api/admin/items'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseInput from '@/components/common/BaseInput.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import IconButton from '@/components/common/IconButton.vue'
import CampaignRewardItem from '@/components/domain/CampaignRewardItem.vue'
import ItemPickerGrid from '@/components/domain/ItemPickerGrid.vue'
import { ITEM_PAGE_SIZE, useItemSearch } from '@/composables/useItemSearch'
import { useItemTypeStore } from '@/stores/itemTypes'
import type { RedeemCodeResponse } from '@/types/api/admin'
import type { ItemResponse, UserItemResponse } from '@/types/api/items'
import { isoToLocalInput, localInputToIso } from '@/utils/events'
import { isItemObtainable } from '@/utils/items'
import { computed, ref, useId, watch } from 'vue'

const props = defineProps<{
  open: boolean
  entry: RedeemCodeResponse | null
}>()

const emit = defineEmits<{
  close: []
  saved: [entry: RedeemCodeResponse]
}>()

const itemTypeStore = useItemTypeStore()
const formId = useId()

const code = ref('')
const startsAt = ref('')
const endsAt = ref('')
const rewards = ref<{ item: ItemResponse; quantity: string | number }[]>([])
const saving = ref(false)
const error = ref('')
const fieldErrors = ref<Record<string, string>>({})

const chosenIds = computed(() => new Set(rewards.value.map((reward) => reward.item.id)))

async function loadItems() {
  const [items] = await Promise.all([getAdminItems({ includeInactive: false }), itemTypeStore.fetchItemTypes()])
  return items
}

const { fetching, error: itemsError, search, page, totalPages, paged } = useItemSearch(
  loadItems,
  (item) => !item.deprecated && isItemObtainable(item) && itemTypeStore.byId.has(item.typeId),
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    code.value = props.entry?.code ?? ''
    startsAt.value = isoToLocalInput(props.entry?.startsAt ?? '')
    endsAt.value = isoToLocalInput(props.entry?.endsAt ?? '')
    rewards.value = props.entry?.rewards.map((reward) => ({ ...reward })) ?? []
    search.value = ''
    page.value = 1
    clearErrors()
  },
  { immediate: true },
)

function clearErrors() {
  error.value = ''
  fieldErrors.value = {}
}

function remove(id: string) {
  rewards.value = rewards.value.filter((reward) => reward.item.id !== id)
}

function toggle({ item }: UserItemResponse) {
  if (chosenIds.value.has(item.id)) remove(item.id)
  else rewards.value.push({ item, quantity: 1 })
}

function changedDate(local: string, saved = '') {
  return local === isoToLocalInput(saved) ? undefined : (localInputToIso(local) ?? undefined)
}

async function save() {
  if (saving.value) return
  saving.value = true
  clearErrors()
  const req = {
    code: code.value.trim(),
    rewards: rewards.value.map(({ item, quantity }) => ({ itemId: item.id, quantity: Number(quantity) })),
    startsAt: changedDate(startsAt.value, props.entry?.startsAt),
    endsAt: changedDate(endsAt.value, props.entry?.endsAt),
  }
  try {
    emit('saved', await (props.entry ? updateRedeemCode(props.entry.id, req) : createRedeemCode(req)))
  } catch (err) {
    const parsed = parseApiError(err, 'Could not save the code')
    fieldErrors.value = fieldMessages(parsed)
    if (!parsed.fieldErrors.length) error.value = parsed.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :open="open" :title="entry ? 'Edit Code' : 'New Code'" max-width="960px" height="760px" @close="emit('close')">
    <div class="code-editor">
      <form :id="formId" class="code-editor__side" @submit.prevent="save">
        <BaseInput v-model="code" label="Code" placeholder="WINTER-2026" required maxlength="32"
          autocomplete="off" spellcheck="false" :error="fieldErrors.code" />
        <BaseInput v-model="startsAt" type="datetime-local" label="Starts" :required="!!entry?.startsAt"
          :error="fieldErrors.startsAt" />
        <BaseInput v-model="endsAt" type="datetime-local" label="Ends" :required="!!entry?.endsAt"
          :error="fieldErrors.endsAt" />

        <div class="code-editor__rewards">
          <span class="field-label">Rewards</span>
          <p v-if="rewards.length === 0" class="caption">Pick at least one item</p>
          <ul v-else class="code-editor__list">
            <li v-for="reward in rewards" :key="reward.item.id">
              <CampaignRewardItem :name="reward.item.name" :item="reward.item">
                <template #action>
                  <div class="code-editor__quantity">
                    <BaseInput v-model="reward.quantity" type="number" min="1" step="1" required
                      :aria-label="`${reward.item.name} quantity`" />
                  </div>
                  <IconButton icon="close" :label="`Remove ${reward.item.name}`" @click="remove(reward.item.id)" />
                </template>
              </CampaignRewardItem>
            </li>
          </ul>
          <p v-if="fieldErrors.rewards" class="error-text" role="alert">{{ fieldErrors.rewards }}</p>
        </div>

        <p v-if="error" class="error-text" role="alert">{{ error }}</p>
      </form>

      <ItemPickerGrid v-model:search="search" v-model:page="page" :items="paged" :loading="fetching"
        :total-pages="totalPages" :page-size="ITEM_PAGE_SIZE" :checked-link-ids="chosenIds" :error="itemsError"
        placeholder="Search items" empty-message="No items found" @select="toggle" />
    </div>

    <template #footer>
      <BaseButton @click="emit('close')">Cancel</BaseButton>
      <BaseButton type="submit" :form="formId" variant="primary" :loading="saving" :disabled="!code.trim() || !rewards.length">
        {{ entry ? 'Save' : 'Create and Turn On' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.code-editor {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-lg);
}

.code-editor__side,
.code-editor__rewards,
.code-editor__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.code-editor__side {
  gap: var(--space-md);
}

.code-editor__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.code-editor__quantity {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 72px;
}

@media (max-width: 767px) {
  .code-editor {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
