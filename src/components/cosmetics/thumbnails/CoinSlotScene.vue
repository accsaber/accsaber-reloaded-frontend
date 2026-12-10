<script setup lang="ts">
import { PIXEL_SCENE_ROWS, usePixelScene } from '@/composables/usePixelScene'
import type { CoinSlotScene } from '@/types/cosmetics/background'
import type { Ctx } from '@/utils/cosmetics/canvasShapes'
import { easeOutQuart } from '@/utils/cosmetics/effects'
import { PIXEL_HEART, block, drawBurst, drawSprite } from '@/utils/cosmetics/pixelScene'
import { clamp01 } from '@/utils/math'

const props = defineProps<{ scene: CoinSlotScene }>()

const CYCLE_S = 4
const DROP_S = 1.2
const LIT_UNTIL_S = 1.6
const RISE_S = 1.8
const BURST_S = 0.6
const COIN_WIDTHS = [5, 3, 1, 3]
const SPARKS = 5
const LIVES = 3
const NARROW_COLS = 90
const PLATE_W = 44
const CHEVRON = ['a...a', '.a.a.', '..a..']

function paintPlate(g: Ctx, ox: number, lit: boolean, t: number): void {
  const s = props.scene
  block(g, ox, 4, PLATE_W, 32, s.deep)
  block(g, ox + 1, 5, 42, 30, s.panel)
  block(g, ox + 1, 5, 42, 1, s.trim)
  for (const [bx, by] of [[3, 7], [40, 7], [3, 32], [40, 32]]) block(g, ox + bx, by, 1, 1, s.trim)
  block(g, ox + 18, 12, 7, 17, lit ? s.lit : s.slot)
  block(g, ox + 19, 13, 5, 15, s.deep)
  block(g, ox + 21, 14, 1, 13, s.wall)
  if (lit || Math.floor(t * 2) % 2) drawSprite(g, CHEVRON, ox + 19, 8, { a: lit ? s.lit : s.trim })
  const lives = Math.floor(t / CYCLE_S) % (LIVES + 1) + (lit ? 1 : 0)
  for (let i = 0; i < LIVES; i++) {
    const on = i < lives
    drawSprite(g, PIXEL_HEART, ox + 29 + i * 4, 19, { a: on ? s.heart : s.trim, b: on ? s.heartShade : s.trim })
  }
}

function paintCoin(g: Ctx, ox: number, u: number, t: number, pad: number): void {
  if (u >= DROP_S) return
  const s = props.scene
  const y = -5 - pad + ((19 + pad) * u * u) / (DROP_S * DROP_S)
  const w = COIN_WIDTHS[Math.floor(t * 9) % 4]
  if (y >= 14) {
    block(g, ox + 21, y, 1, Math.max(0, 5 - (y - 14)), s.coin)
    return
  }
  block(g, ox + 21.5 - w / 2, y, w, 5, s.coin)
  if (w > 1) block(g, ox + 21.5 - w / 2, y, 1, 5, s.lit)
}

function paintHeart(g: Ctx, ox: number, u: number): void {
  const s = props.scene
  const since = u - DROP_S
  if (since < 0) return
  const x = ox + 20
  if (since < RISE_S) {
    g.globalAlpha = clamp01(since * 6)
    drawSprite(g, PIXEL_HEART, x, 11 - easeOutQuart(since / RISE_S) * 9, { a: s.heart, b: s.heartShade })
    g.globalAlpha = 1
    return
  }
  const q = (since - RISE_S) / BURST_S
  if (q < 1) drawBurst(g, x + 1, 3, q, SPARKS, 7, 4, s.lit)
}

usePixelScene(2.2, (g, cols, t, pad) => {
  const u = t % CYCLE_S
  const ox = cols < NARROW_COLS ? Math.round((cols - PLATE_W) / 2) : Math.round(cols * 0.42) - 22
  block(g, 0, -pad, cols, PIXEL_SCENE_ROWS + pad * 2, props.scene.wall)
  paintPlate(g, ox, u > DROP_S - 0.05 && u < LIT_UNTIL_S, t)
  paintCoin(g, ox, u, t, pad)
  paintHeart(g, ox, u)
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
