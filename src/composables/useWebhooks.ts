import { parseApiError } from '@/api/client'
import type { WebhookResponse } from '@/types/api/applications'
import { ref } from 'vue'

export function useWebhooks(applicationId: () => string, fetchWebhooks: (id: string) => Promise<WebhookResponse[]>) {
  const webhooks = ref<WebhookResponse[]>([])
  const webhooksError = ref<string | null>(null)

  function clearWebhooks() {
    webhooks.value = []
    webhooksError.value = null
  }

  async function loadWebhooks(id: string) {
    clearWebhooks()
    try {
      const loaded = await fetchWebhooks(id)
      if (applicationId() === id) webhooks.value = loaded
    } catch (err) {
      if (applicationId() === id) webhooksError.value = parseApiError(err, "Couldn't load the webhooks").message
    }
  }

  return { webhooks, webhooksError, clearWebhooks, loadWebhooks }
}
