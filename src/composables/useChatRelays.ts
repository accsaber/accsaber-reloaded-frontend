import type { ChatRelayResponse } from '@/types/api/applications'
import { ref, watch } from 'vue'

export function useChatRelays(kind: 'clanId' | 'campaignId', channelId: () => string | null) {
  const relays = ref<ChatRelayResponse[]>([])

  watch(
    channelId,
    async (id) => {
      relays.value = []
      if (!id) return
      const { getChatRelays } = await import('@/api/applications')
      const found = await getChatRelays(kind === 'clanId' ? { clanId: id } : { campaignId: id }).catch(() => [])
      if (channelId() === id) relays.value = found
    },
    { immediate: true },
  )

  async function remove(relay: ChatRelayResponse) {
    const previous = relays.value
    relays.value = previous.filter((other) => other.id !== relay.id)
    try {
      const { deleteChatRelay } = await import('@/api/applications')
      await deleteChatRelay(relay.id)
    } catch {
      relays.value = previous
    }
  }

  return { relays, remove }
}
