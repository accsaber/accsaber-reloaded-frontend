import { useCategoryStore } from '@/stores/categories'
import { useModifierStore } from '@/stores/modifiers'
import type { ScoreResponse } from '@/types/api/users'
import type { ScoreDisplay } from '@/types/display'
import { toScoreDisplay } from '@/utils/mappers'
import { computed, defineAsyncComponent, ref } from 'vue'

export const ScoreDetailModal = defineAsyncComponent(() => import('@/components/domain/ScoreDetailModal.vue'))

export function useScoreDetail() {
  const categoryStore = useCategoryStore()
  const modifierStore = useModifierStore()

  const open = ref(false)
  const selected = ref<{ score: ScoreDisplay; userId: string } | null>(null)

  function showScore(score: ScoreDisplay, userId: string) {
    selected.value = { score, userId }
    open.value = true
  }

  function showScoreResponse(score: ScoreResponse) {
    showScore(
      toScoreDisplay(
        score,
        modifierStore.resolveModifierCodes(score.modifierIds),
        categoryStore.getCategoryCode(score.categoryId),
      ),
      score.userId,
    )
  }

  const scoreDetail = computed(() => selected.value && {
    ...selected.value,
    open: open.value,
    onClose: () => { open.value = false },
  })

  return { scoreDetail, showScore, showScoreResponse }
}
