<script setup lang="ts">
import { PIXEL_SCENE_ROWS, usePixelScene } from '@/composables/usePixelScene'
import type { AttractModeScene } from '@/types/cosmetics/background'
import type { Ctx } from '@/utils/cosmetics/canvasShapes'
import { PIXEL_HEART, block, drawBurst, drawDitheredBands, drawSprite } from '@/utils/cosmetics/pixelScene'
import { mod } from '@/utils/math'
import { sinHash01 } from '@/utils/random'

const props = defineProps<{ scene: AttractModeScene }>()

const SPEED = 22
const SEGMENT = 60
const GAP_FROM = 40
const GAP_TO = 47
const HEART_AT = 43
const JUMP_FROM = 33
const JUMP_TO = 53
const JUMP_HEIGHT = 12
const GROUND_ROW = 31
const BURST_COLS = 12
const RUN_A = ['.aa.', '.aa.', 'bbbb', 'bbbb', 'b..b', 'b...']
const RUN_B = ['.aa.', '.aa.', 'bbbb', 'bbbb', '.bb.', '..b.']

function paintSkyline(g: Ctx, cols: number, t: number, near: boolean): void {
  const span = cols + 40
  for (let k = 0; k * 19 < span; k++) {
    const x = mod(k * 19 - t * (near ? 9 : 4), span) - 20
    const h = (near ? 5 : 11) + Math.floor(sinHash01(k + (near ? 9 : 0)) * 9)
    block(g, x, GROUND_ROW - h, near ? 9 : 13, h, near ? props.scene.near : props.scene.far)
  }
}

function paintGround(g: Ctx, cols: number, scroll: number, pad: number): void {
  const s = props.scene
  for (let x = 0; x < cols; x++) {
    const phase = mod(x + scroll, SEGMENT)
    if (phase >= GAP_FROM && phase < GAP_TO) continue
    block(g, x, GROUND_ROW, 1, 1, s.turf)
    block(g, x, GROUND_ROW + 1, 1, 1, s.turfShade)
    block(g, x, GROUND_ROW + 2, 1, PIXEL_SCENE_ROWS - GROUND_ROW - 2 + pad, (x + Math.floor(scroll)) % 6 === 0 ? s.dirtShade : s.dirt)
  }
}

function paintHearts(g: Ctx, cols: number, scroll: number, runnerX: number, t: number): void {
  const s = props.scene
  const first = Math.floor(scroll / SEGMENT) - 1
  for (let seg = first; (seg * SEGMENT + HEART_AT) - scroll < cols; seg++) {
    const x = seg * SEGMENT + HEART_AT - scroll
    const passed = runnerX - x
    if (passed < 0) {
      drawSprite(g, PIXEL_HEART, x - 1, 17 + Math.sin(t * 4 + seg) * 0.6, { a: s.heart, b: s.heartShade })
      continue
    }
    if (passed < BURST_COLS) drawBurst(g, x, 18, passed / BURST_COLS, 4, 6, 6, s.spark)
  }
}

usePixelScene(1.35, (g, cols, t, pad) => {
  const s = props.scene
  const scroll = t * SPEED
  const runnerX = Math.round(cols * 0.4)
  block(g, 0, -pad, cols, pad, s.sky[0])
  drawDitheredBands(g, cols, 1, s.sky, 0, GROUND_ROW)
  paintSkyline(g, cols, t, false)
  paintSkyline(g, cols, t, true)
  block(g, 0, GROUND_ROW, cols, PIXEL_SCENE_ROWS - GROUND_ROW + pad, s.near)
  paintGround(g, cols, scroll, pad)
  paintHearts(g, cols, scroll, runnerX, t)
  const phase = mod(runnerX + scroll, SEGMENT)
  const jump = phase > JUMP_FROM && phase < JUMP_TO ? Math.sin((Math.PI * (phase - JUMP_FROM)) / (JUMP_TO - JUMP_FROM)) * JUMP_HEIGHT : 0
  const pose = jump > 0 || Math.floor(t * 9) % 2 ? RUN_A : RUN_B
  drawSprite(g, pose, runnerX - 2, GROUND_ROW - 6 - jump, { a: s.spark, b: s.runner })
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
