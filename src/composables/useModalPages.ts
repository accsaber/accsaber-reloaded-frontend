import { parseApiError } from '@/api/client'
import type { Page, PaginationParams } from '@/types/pagination'
import { computed, ref, shallowRef, watch } from 'vue'

export function useModalPages<T>(
  loadPage: (params: PaginationParams) => Promise<Page<T>>,
  { size, total, errorText }: { size: number; total: number; errorText: string },
) {
  const pageData = shallowRef<Page<T> | null>(null)
  const page = ref(1)
  const busy = ref(false)
  const error = ref<string | null>(null)

  const items = computed(() => pageData.value?.content ?? [])
  const totalPages = computed(() => pageData.value?.totalPages ?? Math.ceil(total / size))
  const loading = computed(() => busy.value && !pageData.value)
  const refreshing = computed(() => busy.value && !!pageData.value)

  let request = 0

  async function load(target: number) {
    const current = ++request
    busy.value = true
    error.value = null
    try {
      const next = await loadPage({ page: target - 1, size })
      if (current === request) pageData.value = next
    } catch (err) {
      if (current !== request) return
      pageData.value = null
      error.value = parseApiError(err, errorText).message
    } finally {
      if (current === request) busy.value = false
    }
  }

  watch(page, load, { immediate: true })

  return { items, page, totalPages, loading, refreshing, error }
}
