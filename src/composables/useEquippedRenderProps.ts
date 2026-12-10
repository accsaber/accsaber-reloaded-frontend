import { usePreviewStore } from '@/stores/preview'
import type { EquippedItemsResponse } from '@/types/api/items'
import { buildEffectLayers } from '@/utils/cosmetics/effectLayers'
import {
  readBorderColorValue,
  readBorderShapeValue,
  readThumbnailBackgroundValue,
  readTitleValue,
} from '@/utils/cosmetics/readers'
import { resolveEquippedVariant } from '@/utils/items'
import { isCreativesSubdomain } from '@/utils/subdomain'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

export function useEquippedRenderProps(
  source: MaybeRefOrGetter<EquippedItemsResponse | null | undefined>,
  options?: { previewable?: boolean },
) {
  const preview = usePreviewStore()

  const equipped = computed<EquippedItemsResponse>(() => {
    const base = toValue(source) ?? {}
    if (options?.previewable && isCreativesSubdomain) {
      return { ...base, ...preview.overrides }
    }
    return base
  })

  const titleValue = computed(() =>
    resolveEquippedVariant(equipped.value.title, readTitleValue),
  )
  const borderShapeValue = computed(() =>
    resolveEquippedVariant(equipped.value.profile_border_shape, readBorderShapeValue),
  )
  const borderColorValue = computed(() =>
    resolveEquippedVariant(equipped.value.profile_border_color, readBorderColorValue),
  )
  const titleEffects = computed(() =>
    buildEffectLayers(equipped.value.title?.modifiers, equipped.value.title?.unusualEffect, equipped.value.title?.serialNumber),
  )
  const borderEffects = computed(() => [
    ...buildEffectLayers(
      equipped.value.profile_border_shape?.modifiers,
      equipped.value.profile_border_shape?.unusualEffect,
      equipped.value.profile_border_shape?.serialNumber,
    ),
    ...buildEffectLayers(
      equipped.value.profile_border_color?.modifiers,
      equipped.value.profile_border_color?.unusualEffect,
      equipped.value.profile_border_color?.serialNumber,
    ),
  ])

  const thumbnailValue = computed(() =>
    resolveEquippedVariant(equipped.value.profile_thumbnail_background, readThumbnailBackgroundValue),
  )
  const thumbnailEffects = computed(() =>
    buildEffectLayers(
      equipped.value.profile_thumbnail_background?.modifiers,
      equipped.value.profile_thumbnail_background?.unusualEffect,
      equipped.value.profile_thumbnail_background?.serialNumber,
    ),
  )

  return {
    equipped,
    titleValue,
    borderShapeValue,
    borderColorValue,
    titleEffects,
    borderEffects,
    thumbnailValue,
    thumbnailEffects,
  }
}
