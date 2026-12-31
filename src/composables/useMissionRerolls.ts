import { parseApiError } from '@/api/client'
import type { MissionResponse } from '@/types/api/missions'
import { ref } from 'vue'

export type RerollStep = 'hidden' | 'idle' | 'blocked' | 'asking' | 'rolling'

export function useMissionRerolls(
  swapMission: (id: string, next: MissionResponse) => void,
  reloadMissions: () => Promise<void>,
) {
  const left = ref<number | null>()
  const current = ref<{ id: string; step: 'asking' | 'rolling' | 'failed'; error?: string } | null>(null)

  async function loadLeft() {
    try {
      const { getRerollsLeft } = await import('@/api/missions')
      left.value = await getRerollsLeft()
    } catch {
      left.value = null
    }
  }

  function stepOf({ id, pool, status }: MissionResponse): RerollStep | undefined {
    if (status !== 'active' || (pool !== 'daily' && pool !== 'weekly')) return undefined
    if (!left.value) return 'hidden'
    const { id: currentId, step } = current.value ?? {}
    if (currentId === id && step !== 'failed') return step
    return step === 'rolling' ? 'blocked' : 'idle'
  }

  function errorOf({ id }: MissionResponse): string | undefined {
    return current.value?.id === id ? current.value.error : undefined
  }

  function toggleAsk({ id }: MissionResponse) {
    if (current.value?.step === 'rolling') return
    const asking = current.value?.id === id && current.value.step === 'asking'
    current.value = asking ? null : { id, step: 'asking' }
  }

  async function reroll({ id }: MissionResponse) {
    current.value = { id, step: 'rolling' }
    try {
      const { rerollMission } = await import('@/api/missions')
      swapMission(id, await rerollMission(id))
      left.value!--
      current.value = null
    } catch (err) {
      const { status, message } = parseApiError(err, "Couldn't reroll this mission, try again")
      if (status === 404) {
        await reloadMissions()
        current.value = null
        return
      }
      if (status === 409) await loadLeft()
      current.value = { id, step: 'failed', error: message }
    }
  }

  return { left, loadLeft, stepOf, errorOf, toggleAsk, reroll }
}
