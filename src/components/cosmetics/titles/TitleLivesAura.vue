<script setup lang="ts">
import { pigments, useTitleAura } from '@/composables/useTitleAura'
import type { TitleLivesAuraSpec } from '@/types/cosmetics/title'
import { easeOutQuart } from '@/utils/cosmetics/effects'
import { PIXEL_HEART_BIG, drawSprite } from '@/utils/cosmetics/pixelScene'
import { clamp01 } from '@/utils/math'

const props = defineProps<{
  aura: TitleLivesAuraSpec
  light: boolean
}>()

const RISE_S = 1.5
const STAGGER_S = 0.18

const palette = pigments(props.aura, props.light, { color: '#ffffff', shade: '#c0c0c0' })

useTitleAura({
  staticT: 0.9,
  draw(ctx, { rect, t }) {
    const count = Math.max(1, props.aura.count)
    const px = Math.max(1, Math.round(rect.fs / 6))
    const u = t % (props.aura.everyS ?? 4)
    for (let i = 0; i < count; i++) {
      const p = (u - i * STAGGER_S) / RISE_S
      if (p <= 0 || p >= 1) continue
      const x = rect.x + (rect.w * (i + 0.5)) / count - px * 2.5
      const y = rect.y + rect.h * 0.3 - easeOutQuart(p) * rect.fs * 0.95
      ctx.globalAlpha = clamp01(p * 8) * clamp01((1 - p) * 3)
      drawSprite(ctx, PIXEL_HEART_BIG, x, y, { a: palette.color, b: palette.shade }, px)
    }
    ctx.globalAlpha = 1
  },
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
