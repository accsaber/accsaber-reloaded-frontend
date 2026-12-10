import { useElementCanvas } from '@/composables/useCanvasScene'
import type { Ctx } from '@/utils/cosmetics/canvasShapes'
import { offscreenLayer } from '@/utils/cosmetics/sceneLayer'
import { useTemplateRef } from 'vue'

export const PIXEL_SCENE_ROWS = 40
const MIN_COLS = 64

export function usePixelScene(
  staticT: number,
  paint: (g: Ctx, cols: number, t: number, pad: number) => void,
): void {
  const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
  let layer: HTMLCanvasElement | null = null
  let grid: Ctx | null = null
  let cols = 0
  let cell = 0
  let pad = 0

  function resize(w: number, h: number): void {
    cell = Math.min(h / PIXEL_SCENE_ROWS, w / MIN_COLS)
    cols = Math.ceil(w / cell)
    pad = Math.max(0, Math.ceil((h / cell - PIXEL_SCENE_ROWS) / 2))
    const made = offscreenLayer(cols, PIXEL_SCENE_ROWS + pad * 2, 1)
    layer = made[0]
    grid = made[1]
    grid?.translate(0, pad)
  }

  useElementCanvas(canvasRef, {
    fps: 20,
    init: resize,
    resize,
    draw(ctx, w, h, now, reduced) {
      ctx.clearRect(0, 0, w, h)
      if (!layer || !grid) return
      grid.globalAlpha = 1
      paint(grid, cols, reduced ? staticT : now / 1000, pad)
      ctx.imageSmoothingEnabled = false
      const sceneH = layer.height * cell
      ctx.drawImage(layer, 0, Math.round((h - sceneH) / 2), cols * cell, sceneH)
    },
  })
}
