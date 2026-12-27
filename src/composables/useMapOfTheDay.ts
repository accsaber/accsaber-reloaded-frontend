import { useNow } from '@/composables/useNow'
import { useRefetchOnFocus } from '@/composables/useRefetchOnFocus'
import type { MapOfTheDayResponse } from '@/types/api/missions'
import { dedupeRequest } from '@/utils/dedupe'
import { computed, ref, shallowRef, watch } from 'vue'

const REFRESH_MS = 5 * 60_000

const latest = shallowRef<MapOfTheDayResponse | null>(null)
const loading = ref(true)

async function load() {
  try {
    const { getMapOfTheDay } = await import('@/api/missions')
    latest.value = await dedupeRequest('map-of-the-day', getMapOfTheDay)
  } catch {
    return
  } finally {
    loading.value = false
  }
}

export function useMapOfTheDay() {
  const now = useNow(30_000)
  const today = computed(() =>
    latest.value && now.value < Date.parse(latest.value.endsAt) ? latest.value : null,
  )
  watch(today, (entry) => {
    if (entry) return
    loading.value = true
    void load()
  })
  useRefetchOnFocus(load, REFRESH_MS)
  void load()
  return { today, loading }
}
