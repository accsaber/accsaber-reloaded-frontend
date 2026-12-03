import { computed, type Ref } from 'vue'
import { mediaMatches, PHONE_MEDIA_QUERY } from '@/composables/useMediaQuery'
import { useSettingsStore } from '@/stores/settings'

const QUERY = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  return mediaMatches(QUERY).value
}

export function useReducedMotion(): Readonly<Ref<boolean>> {
  return mediaMatches(QUERY)
}

let stillItems: Readonly<Ref<boolean>> | null = null

export function useStillItems(): Readonly<Ref<boolean>> {
  if (stillItems) return stillItems
  const reduced = mediaMatches(QUERY)
  const phone = mediaMatches(PHONE_MEDIA_QUERY)
  const settings = useSettingsStore()
  stillItems = computed(() => reduced.value || (phone.value && !settings.appearance['appearance.animateItemsOnMobile']))
  return stillItems
}
