import { useElementCanvas } from '@/composables/useCanvasScene'
import type { Ctx } from '@/utils/cosmetics/canvasShapes'
import { offscreenLayer } from '@/utils/cosmetics/sceneLayer'
import { useTemplateRef } from 'vue'

export const PIXEL_SCENE_ROWS = 40
const MIN_COLS = 64

export function usePixelScene(
  staticT: number,
  paint: (g: Ctx, cols: number, t: number) => void,
): void {
  const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
  let layer: HTMLCanvasElement | null = null
  let grid: Ctx | null = null
  let cols = 0
  let cell = 0

  function resize(w: number, h: number): void {
    cell = Math.min(h / PIXEL_SCENE_ROWS, w / MIN_COLS)
    cols = Math.ceil(w / cell)
    const made = offscreenLayer(cols, PIXEL_SCENE_ROWS, 1)
    layer = made[0]
    grid = made[1]
  }

  useElementCanvas(canvasRef, {
    fps: 20,
    init: resize,
    resize,
    draw(ctx, w, h, now, reduced) {
      ctx.clearRect(0, 0, w, h)
      if (!layer || !grid) return
      grid.globalAlpha = 1
      paint(grid, cols, reduced ? staticT : now / 1000)
      ctx.imageSmoothingEnabled = false
      const sceneH = PIXEL_SCENE_ROWS * cell
      ctx.drawImage(layer, 0, 0, cols * cell, sceneH)
      if (sceneH < h) ctx.drawImage(layer, 0, PIXEL_SCENE_ROWS - 1, cols, 1, 0, sceneH, cols * cell, h - sceneH)
    },
  })
}
