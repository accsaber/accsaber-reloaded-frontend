<script setup lang="ts">
import { useElementCanvas } from '@/composables/useCanvasScene'
import type { BorderShapePathValue, RetroFill } from '@/types/cosmetics/border'
import { parseHex, rgbLuminance, type RGB } from '@/utils/color'
import { bayer4 } from '@/utils/cosmetics/pixelScene'
import { offscreenLayer } from '@/utils/cosmetics/sceneLayer'
import { traceBox } from '@/utils/cosmetics/shapeTrace'
import { clamp, clamp01 } from '@/utils/math'
import { hash01 } from '@/utils/random'
import { isThemedRef } from '@/utils/shapeSilhouette'
import { useTemplateRef, watch } from 'vue'

const props = defineProps<{
  fill: RetroFill
  margin?: number
  paths: BorderShapePathValue[]
  viewBox: string
}>()

const MARGIN = props.margin ?? 25
const CELLS = 90
const STATIC_T = 3.4
const EDGE = 2
const FREE = -1
const SPARKLES = 3
const SPARKLE_S = 1.6

const grey: RGB = [128, 128, 128]
const tones = props.fill.tones.map((hex) => parseHex(hex) ?? grey)
const outline = parseHex(props.fill.outline) ?? grey
const spark = props.fill.spark ? parseHex(props.fill.spark) : null
const last = tones.length - 1

let layer: HTMLCanvasElement | null = null
let grid: CanvasRenderingContext2D | null = null
let image: ImageData | null = null
let cols = 0
let rows = 0
let mask = new Uint8Array(0)
let fixed = new Int8Array(0)
let nudge = new Int8Array(0)
let depth = new Float32Array(0)
let edges: number[] = []
let solid: number[] = []
let lit: number[] = []

function applyTransform(g: CanvasRenderingContext2D, transform: string | undefined): void {
  if (!transform) return
  for (const m of transform.matchAll(/(translate|scale)\(([^)]*)\)/g)) {
    const [a, b] = m[2].trim().split(/[\s,]+/).map(Number)
    if (m[1] === 'translate') g.translate(a, b ?? 0)
    else g.scale(a, b ?? a)
  }
}

function paint(ref: string | undefined, decor: boolean): string | null {
  if (!ref || ref === 'none') return null
  if (!decor) return '#fff'
  return isThemedRef(ref) ? null : ref
}

function rasterize(g: CanvasRenderingContext2D, decor: boolean): Uint8ClampedArray {
  const vb = traceBox(props.viewBox)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, cols, rows)
  g.setTransform(cols / vb.w, 0, 0, rows / vb.h, (-vb.x * cols) / vb.w, (-vb.y * rows) / vb.h)
  for (const p of props.paths) {
    const fill = paint(p.fill, decor)
    const stroke = paint(p.stroke, decor)
    if (!fill && !stroke) continue
    const path = new Path2D(p.d)
    g.save()
    applyTransform(g, p.transform)
    if (fill) {
      g.globalAlpha = decor ? (p.fillOpacity ?? 1) : 1
      g.fillStyle = fill
      g.fill(path)
    }
    if (stroke) {
      g.globalAlpha = decor ? (p.strokeOpacity ?? 1) : 1
      g.strokeStyle = stroke
      g.lineWidth = p.strokeWidth ?? 1
      g.lineCap = p.strokeLinecap ?? 'butt'
      g.lineJoin = p.strokeLinejoin ?? 'miter'
      g.stroke(path)
    }
    g.restore()
  }
  return g.getImageData(0, 0, cols, rows).data
}

function readSilhouette(alpha: Uint8ClampedArray): void {
  const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && alpha[(y * cols + x) * 4 + 3] >= 128
  edges = []
  solid = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const j = y * cols + x
      if (!filled(x, y)) continue
      const inner = filled(x - 1, y) && filled(x + 1, y) && filled(x, y - 1) && filled(x, y + 1)
      mask[j] = inner ? 1 : EDGE
      solid.push(j)
      if (!inner) edges.push(j)
      const fx = ((x + 0.5) / cols) * (100 + MARGIN * 2) - MARGIN
      const fy = ((y + 0.5) / rows) * (100 + MARGIN * 2) - MARGIN
      depth[j] = clamp01(((fx - 50) * 0.208 + (fy - 50) * 0.978) / 118.6 + 0.5)
    }
  }
}

function readDecor(px: Uint8ClampedArray): void {
  for (let j = 0; j < cols * rows; j++) {
    const a = px[j * 4 + 3]
    const lum = rgbLuminance(px[j * 4], px[j * 4 + 1], px[j * 4 + 2])
    fixed[j] = a >= 128 ? Math.round((1 - lum) * last) : FREE
    nudge[j] = a >= 128 || a < 10 ? 0 : lum < 0.5 ? 1 : -1
  }
}

function build(): void {
  if (!grid || !image || cols === 0) return
  mask.fill(0)
  image.data.fill(0)
  readSilhouette(rasterize(grid, false))
  readDecor(rasterize(grid, true))
}

function resize(w: number, h: number, _now: number, scale: number): void {
  const cell = Math.max(1, Math.round((w * scale) / CELLS))
  cols = Math.max(1, Math.round((w * scale) / cell))
  rows = Math.max(1, Math.round((h * scale) / cell))
  const made = offscreenLayer(cols, rows, 1)
  layer = made[0]
  grid = made[1]
  image = grid?.createImageData(cols, rows) ?? null
  mask = new Uint8Array(cols * rows)
  fixed = new Int8Array(cols * rows)
  nudge = new Int8Array(cols * rows)
  depth = new Float32Array(cols * rows)
  build()
}

function toneAt(j: number, x: number, y: number, t: number, bar: number): RGB {
  if (mask[j] === EDGE) return outline
  if (fixed[j] !== FREE) return tones[fixed[j]]
  const { motion } = props.fill
  const d = depth[j]
  let v = d * last + nudge[j]
  if (motion === 'drift') v += Math.sin(t * 0.7) * 0.9
  else if (motion === 'shimmer') v -= 0.45 * Math.sin(t * 1.6 + d * 9)
  else {
    if (y & 1) v += 0.8
    if (Math.abs(y - bar) < 2) v -= 1.3
    if (hash01(j + Math.floor(t * 2) * 977) > 0.992) v = 0
  }
  let i = Math.floor(v)
  if (v - i > bayer4(x, y)) i++
  return tones[clamp(i, 0, last)]
}

function put(data: Uint8ClampedArray, j: number, c: RGB): void {
  data[j * 4] = c[0]
  data[j * 4 + 1] = c[1]
  data[j * 4 + 2] = c[2]
  data[j * 4 + 3] = 255
}

function sparkle(data: Uint8ClampedArray, t: number): void {
  if (!spark || edges.length === 0) return
  for (let s = 0; s < SPARKLES; s++) {
    const local = t / SPARKLE_S + s / SPARKLES
    const cycle = Math.floor(local)
    if (local - cycle > 0.4) continue
    const j = edges[Math.floor(hash01(s * 73 + cycle * 19) * edges.length)]
    const x = j % cols
    for (const k of [j, j - cols, j + cols, x > 0 ? j - 1 : j, x < cols - 1 ? j + 1 : j]) {
      if (k < 0 || k >= cols * rows) continue
      put(data, k, spark)
      if (!mask[k]) lit.push(k)
    }
  }
}

function shade(t: number): void {
  if (!image) return
  const data = image.data
  const bar = ((t / 3) % 1) * rows
  for (const k of lit) data[k * 4 + 3] = 0
  lit = []
  for (const j of solid) put(data, j, toneAt(j, j % cols, Math.floor(j / cols), t, bar))
  sparkle(data, t)
}

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

useElementCanvas(canvasRef, {
  fps: 12,
  init: resize,
  resize,
  draw(ctx, w, h, now, reduced) {
    ctx.clearRect(0, 0, w, h)
    if (!layer || !grid || !image) return
    shade(reduced ? STATIC_T : now / 1000)
    grid.putImageData(image, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(layer, 0, 0, w, h)
  },
})

watch(() => props.paths, build)
</script>

<template>
  <canvas ref="canvas" class="fx-canvas" aria-hidden="true" />
</template>
