<script setup lang="ts">
import BaseInput from '@/components/common/BaseInput.vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useFloatingPanel } from '@/composables/useFloatingPanel'
import type { WebhookTargetType } from '@/types/api/applications'
import { formatDifficulty } from '@/utils/mappers'
import { ref, watch } from 'vue'

interface Option {
  id: string
  label: string
  note: string
}

type SearchType = Exclude<WebhookTargetType, 'player'>

const SEARCH: Record<SearchType, (search: string) => Promise<Option[]>> = {
  clan: async (search) => {
    const { getClans } = await import('@/api/clans')
    const page = await getClans({ search, size: 8 })
    return page.content.map(({ clan }) => ({ id: clan.id, label: clan.name, note: clan.tag }))
  },
  campaign: async (search) => {
    const { getCampaigns } = await import('@/api/campaigns')
    const page = await getCampaigns({ search, size: 8 })
    return page.content.map((c) => ({ id: c.id, label: c.name, note: c.creatorName ?? '' }))
  },
  map: async (search) => {
    const { getDifficulties } = await import('@/api/maps')
    const page = await getDifficulties({ search, size: 8 })
    return page.content.map((d) => ({
      id: d.id,
      label: d.songName,
      note: `${formatDifficulty(d.difficulty)}, mapped by ${d.mapAuthor}`,
    }))
  },
}

const props = defineProps<{ type: SearchType; error?: string }>()
const id = defineModel<string | null>({ required: true })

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
  id.value = null
  open()
}

function pick(option: Option) {
  id.value = option.id
  query.value = option.label
  close()
}
</script>

<template>
  <div ref="triggerRef">
    <BaseInput
      :model-value="query"
      :placeholder="`Search a ${type} by name`"
      :aria-label="`Target ${type}`"
      :error="error"
      autocomplete="off"
      @update:model-value="onInput"
      @focus="open"
    />
    <Teleport to="body">
      <Transition name="pop">
        <div v-if="isOpen && term.trim().length >= 2 && !id" ref="panelRef" class="user-picker__panel" :style="panelStyle">
          <div v-if="results.length === 0" class="user-picker__status">
            {{ searching ? 'Searching...' : 'Nothing found' }}
          </div>
          <button
            v-for="option in results"
            :key="option.id"
            type="button"
            class="user-picker__option target-search__option"
            @click="pick(option)"
          >
            <span>{{ option.label }}</span>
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
