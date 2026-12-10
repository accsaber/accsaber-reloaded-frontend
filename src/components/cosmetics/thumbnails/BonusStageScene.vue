<script setup lang="ts">
import { PIXEL_SCENE_ROWS, usePixelScene } from '@/composables/usePixelScene'
import type { BonusStageScene } from '@/types/cosmetics/background'
import type { Ctx } from '@/utils/cosmetics/canvasShapes'
import { easeOutQuart } from '@/utils/cosmetics/effects'
import { PIXEL_HEART, PIXEL_HEART_BIG, block, drawDitheredBands, drawSprite } from '@/utils/cosmetics/pixelScene'
import { sinHash01 } from '@/utils/random'

const props = defineProps<{ scene: BonusStageScene }>()

const COLS_PER_HEART = 10
const TRAVEL = 0.78
const GLOW_FROM_ROW = 24
const SPARKS = 5

function paintHeart(g: Ctx, cols: number, t: number, i: number, pad: number): void {
  const { tones, spark } = props.scene
  const period = 3.4 + sinHash01(i) * 2.8
  const local = t + sinHash01(i + 0.4) * period
  const lap = Math.floor(local / period)
  const u = local / period - lap
  const x = 3 + Math.floor(sinHash01(i * 3.1 + lap * 0.7) * (cols - 8))
  if (u < TRAVEL) {
    const p = easeOutQuart(u / TRAVEL)
    const step = Math.min(tones.length - 2, Math.floor(p * (tones.length - 1)))
    g.globalAlpha = Math.min(1, (u / TRAVEL) * 8)
    drawSprite(g, i % 3 === 0 ? PIXEL_HEART_BIG : PIXEL_HEART, x, PIXEL_SCENE_ROWS + 1 + pad - p * (38 + pad * 2), { a: tones[step + 1], b: tones[step] })
    return
  }
  const q = (u - TRAVEL) / (1 - TRAVEL)
  g.globalAlpha = Math.max(0, 1 - q * q)
  for (let s = 0; s < SPARKS; s++) {
    const angle = -Math.PI / 2 + (sinHash01(i + s * 0.61 + lap) - 0.5) * Math.PI * 1.3
    const dist = easeOutQuart(q) * (3 + sinHash01(i + s * 0.17) * 4)
    const size = q < 0.3 ? 2 : 1
    block(g, x + 1 + Math.cos(angle) * dist, 4 - pad + Math.sin(angle) * dist, size, size, spark)
  }
}

usePixelScene(7.3, (g, cols, t, pad) => {
  const { sky, glow } = props.scene
  block(g, 0, -pad, cols, PIXEL_SCENE_ROWS + pad, sky)
  drawDitheredBands(g, cols, 1, [sky, ...glow], GLOW_FROM_ROW, PIXEL_SCENE_ROWS)
  block(g, 0, PIXEL_SCENE_ROWS, cols, pad, glow[glow.length - 1])
  const hearts = Math.ceil(cols / COLS_PER_HEART)
  for (let i = 0; i < hearts; i++) paintHeart(g, cols, t, i, pad)
  g.globalAlpha = 1
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
