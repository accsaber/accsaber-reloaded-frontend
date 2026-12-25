<script setup lang="ts">
import BaseInput from '@/components/common/BaseInput.vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useFloatingPanel } from '@/composables/useFloatingPanel'
import type { WebhookTargetType } from '@/types/api/applications'
import { targetLabel, type NamedTarget } from '@/utils/webhookEvents'
import { ref, watch } from 'vue'

interface Option {
  target: NamedTarget
  note: string
}

type SearchType = Exclude<WebhookTargetType, 'player'>

const SEARCH: Record<SearchType, (search: string) => Promise<Option[]>> = {
  clan: async (search) => {
    const { getClans } = await import('@/api/clans')
    const page = await getClans({ search, size: 8 })
    return page.content.map(({ clan }) => ({ target: { type: 'clan', id: clan.id, clan }, note: clan.tag }))
  },
  campaign: async (search) => {
    const { getCampaigns } = await import('@/api/campaigns')
    const page = await getCampaigns({ search, size: 8 })
    return page.content.map((campaign) => ({
      target: { type: 'campaign', id: campaign.id, campaign },
      note: campaign.creatorName ?? '',
    }))
  },
  map: async (search) => {
    const { getDifficulties } = await import('@/api/maps')
    const page = await getDifficulties({ search, size: 8 })
    return page.content.map((map) => ({
      target: { type: 'map', id: map.id, map },
      note: `Mapped by ${map.mapAuthor}`,
    }))
  },
}

const props = defineProps<{ type: SearchType }>()
const emit = defineEmits<{ pick: [target: NamedTarget] }>()

const query = ref('')
const term = useDebouncedRef(query, 200)
const results = ref<Option[]>([])
const searching = ref(false)
const { isOpen, triggerRef, panelRef, panelStyle, open, close } = useFloatingPanel({ width: 'trigger', gap: 4 })

let requestId = 0

watch(term, async (value) => {
  const run = ++requestId
  const search = value.trim()
  if (search.length < 2) {
    results.value = []
    searching.value = false
    return
  }
  searching.value = true
  const found = await SEARCH[props.type](search).catch(() => [])
  if (run !== requestId) return
  results.value = found
  searching.value = false
})

function onInput(value: string | number) {
  query.value = String(value)
  open()
}

function pick(option: Option) {
  emit('pick', option.target)
  query.value = ''
  close()
}
</script>

<template>
  <div ref="triggerRef">
    <BaseInput
      :model-value="query"
      :placeholder="`Search a ${type} by name`"
      :aria-label="`Target ${type}`"
      autocomplete="off"
      @update:model-value="onInput"
      @focus="open"
    />
    <Teleport to="body">
      <Transition name="pop">
        <div v-if="isOpen && term.trim().length >= 2" ref="panelRef" class="user-picker__panel" :style="panelStyle">
          <div v-if="results.length === 0" class="user-picker__status">
            {{ searching ? 'Searching...' : 'Nothing found' }}
          </div>
          <button
            v-for="option in results"
            :key="option.target.id"
            type="button"
            class="user-picker__option target-search__option"
            @click="pick(option)"
          >
            <span>{{ targetLabel(option.target) }}</span>
            <span class="caption">{{ option.note }}</span>
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.target-search__option {
  justify-content: space-between;
  gap: var(--space-md);
}
</style>
