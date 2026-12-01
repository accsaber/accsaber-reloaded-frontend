<script setup lang="ts">
import { useElementCanvas } from '@/composables/useCanvasScene'
import type { GroveScene } from '@/types/cosmetics/background'
import { lerpHex, lighten, parseHex } from '@/utils/color'
import { type Ctx, type Point, fillCircle } from '@/utils/cosmetics/canvasShapes'
import { drawBranch, drawDrift, drawWisp, type DriftSprite } from '@/utils/cosmetics/graveyardScenery'
import { withAlpha } from '@/utils/cosmetics/overlayCanvas'
import { cloudMask, createRadialSprite, layeredWave, offscreenLayer, paintSky, tintLayer } from '@/utils/cosmetics/sceneLayer'
import { quadPoint } from '@/utils/cosmetics/snowGlobeKit'
import { clamp01 } from '@/utils/math'
import { hash01 } from '@/utils/random'
import { useTemplateRef } from 'vue'

const props = defineProps<{ scene: GroveScene }>()

const STATIC_T = 6

type Edge = (x: number) => number
type Spot = [x: number, y: number, color: string]

interface Vine {
  x: number
  len: number
  r: number
  petal: string
  core: string
  glow: string
  phase: number
  at: Point
}

type Palette = Required<GroveScene> & { far: string; mid: string }

let built: GroveScene | null = null
let size: [w: number, h: number, scale: number] = [0, 0, 1]
let pal: Palette
let s = 1
let back: HTMLCanvasElement | null = null
let front: HTMLCanvasElement | null = null
let clusters: Spot[] = []
let shelves: Spot[] = []
let vines: Vine[] = []
let midFog: DriftSprite[] = []
let lowFog: DriftSprite[] = []
let flies = 0
const sprites = new Map<string, HTMLCanvasElement>()

function palette(sc: GroveScene): Palette {
  const mist = sc.mist ?? '#8cc8aa'
  const fogged = lerpHex(sc.skyBottom, mist, 0.2)
  return {
    ...sc,
    base: sc.base ?? 'dark',
    vine: lerpHex(sc.vine, sc.trunk, 0.45),
    fireflyAlt: sc.fireflyAlt ?? sc.firefly,
    mushroomA: sc.mushroomA ?? '#5ce0c8',
    mushroomB: sc.mushroomB ?? '#b07ce8',
    wisp: sc.wisp ?? '#bfe8ff',
    mist,
    far: lerpHex(sc.trunk, fogged, 0.7),
    mid: lerpHex(sc.trunk, fogged, 0.36),
  }
}

function trunkPath(ctx: Ctx, x: number, lean: number, tw: number, flare: number, gy: number): void {
  const xt = x + lean
  ctx.beginPath()
  ctx.moveTo(xt - tw * 0.45, -s * 4)
  ctx.bezierCurveTo(xt - tw * 0.4, gy * 0.5, x - tw * 0.5, gy - tw * 1.3, x - tw * (0.5 + flare), gy + s * 3)
  ctx.lineTo(x + tw * (0.5 + flare), gy + s * 3)
  ctx.bezierCurveTo(x + tw * 0.5, gy - tw * 1.3, xt + tw * 0.4, gy * 0.5, xt + tw * 0.45, -s * 4)
  ctx.closePath()
}

function fillBelow(ctx: Ctx, w: number, h: number, edge: Edge, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + s * 2; x += s * 2) ctx.lineTo(x, edge(x))
  ctx.lineTo(w, h)
  ctx.fill()
}

function fade(ctx: Ctx, w: number, h: number, from: number, alpha: number): void {
  const g = ctx.createLinearGradient(0, h * from, 0, h)
  g.addColorStop(0, withAlpha(pal.mist, 0))
  g.addColorStop(1, withAlpha(pal.mist, alpha))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function drawCanopy(ctx: Ctx, w: number, edge: Edge, color: string, k: number): void {
  fillBelow(ctx, w, -s, edge, color)
  for (let x = 0, i = 0; x <= w; x += s * 4.5, i++) {
    const r = s * (3 + hash01(i * 7 + k) * 5)
    fillCircle(ctx, x + (hash01(i * 11 + k) - 0.5) * s * 4, edge(x) - r * 0.35, r)
  }
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(0.6, s * 0.5)
  ctx.beginPath()
  for (let x = 0, i = 0; x <= w; x += s * 2.1, i++) {
    ctx.moveTo(x, edge(x))
    ctx.lineTo(x + (hash01(i * 17 + k) - 0.5) * s * 1.5, edge(x) + s * (2 + Math.pow(hash01(i * 13 + k), 3) * 20))
  }
  ctx.stroke()
}

function drawMushroom(ctx: Ctx, x: number, y: number, r: number, tilt: number, color: string): void {
  const sh = r * 1.5
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.fillStyle = lerpHex(pal.trunk, color, 0.5)
  ctx.beginPath()
  ctx.moveTo(-r * 0.24, 0)
  ctx.quadraticCurveTo(-r * 0.08, -sh * 0.5, -r * 0.16, -sh)
  ctx.lineTo(r * 0.16, -sh)
  ctx.quadraticCurveTo(r * 0.08, -sh * 0.5, r * 0.24, 0)
  ctx.fill()
  const g = ctx.createLinearGradient(0, -sh - r, 0, -sh + r * 0.2)
  g.addColorStop(0, lerpHex(color, pal.trunk, 0.6))
  g.addColorStop(1, lighten(color, 0.25))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-r, -sh)
  ctx.bezierCurveTo(-r, -sh - r * 1.25, r, -sh - r * 1.25, r, -sh)
  ctx.quadraticCurveTo(0, -sh + r * 0.3, -r, -sh)
  ctx.fill()
  ctx.restore()
}

function paintClearing(ctx: Ctx, w: number, h: number, lightX: number): void {
  paintSky(ctx, w, h, [pal.skyTop, pal.skyBottom])
  ctx.save()
  ctx.translate(lightX, h * 0.58)
  ctx.scale(Math.max(w * 0.55, h * 0.5), h * 0.6)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, withAlpha(pal.mist, 0.2))
  g.addColorStop(0.5, withAlpha(pal.mist, 0.06))
  g.addColorStop(1, withAlpha(pal.mist, 0))
  ctx.fillStyle = g
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function paintFarTrunks(ctx: Ctx, w: number, h: number): void {
  const n = Math.round(w / (s * 13))
  ctx.fillStyle = pal.far
  for (let i = 0; i < n; i++) {
    const x = ((i + hash01(i * 3 + 1)) / n) * w
    const tw = s * (2 + hash01(i * 5 + 2) * 3.5)
    const lean = (hash01(i * 7 + 3) - 0.5) * s * 10
    ctx.beginPath()
    ctx.moveTo(x - tw / 2 + lean, 0)
    ctx.lineTo(x + tw / 2 + lean, 0)
    ctx.lineTo(x + tw * 0.7, h)
    ctx.lineTo(x - tw * 0.7, h)
    ctx.fill()
  }
}

function paintShafts(ctx: Ctx, w: number, h: number): void {
  const n = Math.max(3, Math.round(w / (s * 55)))
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.92)
  g.addColorStop(0, withAlpha(pal.mist, 0))
  g.addColorStop(0.2, withAlpha(pal.mist, 0.07))
  g.addColorStop(1, withAlpha(pal.mist, 0))
  ctx.fillStyle = g
  for (let i = 0; i < n; i++) {
    const x0 = ((i + 0.1 + hash01(i * 11 + 4) * 0.6) / n) * w - h * 0.15
    const bw = s * (5 + hash01(i * 13 + 6) * 11)
    ctx.beginPath()
    ctx.moveTo(x0, 0)
    ctx.lineTo(x0 + bw, 0)
    ctx.lineTo(x0 + bw * 1.8 + h * 0.3, h)
    ctx.lineTo(x0 + h * 0.3, h)
    ctx.fill()
  }
}

function paintMidTrunks(ctx: Ctx, w: number, h: number, ground: Edge): void {
  const n = Math.round(w / (s * 34))
  ctx.fillStyle = pal.mid
  ctx.strokeStyle = pal.mid
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.15 + hash01(i * 3 + 90) * 0.7) / n) * w
    const lean = (hash01(i * 7 + 92) - 0.5) * s * 16
    trunkPath(ctx, x, lean, s * (6 + hash01(i * 5 + 91) * 5), 0.35, ground(x))
    ctx.fill()
    const ang = hash01(i * 9 + 93) < 0.5 ? Math.PI + 0.6 : -0.6
    drawBranch(ctx, x + lean * 0.7, h * (0.22 + hash01(i * 11 + 94) * 0.2), ang, s * 15, s * 1.6, 2, i + 5, hash01)
  }
}

function paintBack(w: number, h: number, scale: number): HTMLCanvasElement {
  const [c, ctx] = offscreenLayer(w, h, scale)
  if (!ctx) return c
  const ground: Edge = (x) => h - s * (17 + 4 * layeredWave(x / (s * 90), 0.81))
  paintClearing(ctx, w, h, w * 0.6)
  paintFarTrunks(ctx, w, h)
  fade(ctx, w, h, 0.3, 0.08)
  drawCanopy(ctx, w, (x) => s * (21 + 9 * layeredWave(x / (s * 60), 0.57)), lerpHex(pal.mid, pal.far, 0.2), 400)
  paintShafts(ctx, w, h)
  fillBelow(ctx, w, h, ground, pal.mid)
  paintMidTrunks(ctx, w, h, ground)
  fade(ctx, w, h, 0.45, 0.05)
  return c
}

function paintBark(ctx: Ctx, h: number, x: number, lean: number, tw: number, gy: number, inward: number): void {
  ctx.save()
  trunkPath(ctx, x, lean, tw, 0.5, gy)
  ctx.clip()
  ctx.strokeStyle = withAlpha(pal.mist, 0.07)
  ctx.lineWidth = Math.max(0.6, s * 0.6)
  for (let k = 0; k < 4; k++) {
    const bx = x + lean * 0.5 + (k - 1.5) * tw * 0.2
    ctx.beginPath()
    ctx.moveTo(bx + lean * 0.5, 0)
    ctx.bezierCurveTo(bx + s * 2, h * 0.3, bx - s * 2, h * 0.6, bx - lean * 0.5, h)
    ctx.stroke()
  }
  ctx.strokeStyle = withAlpha(pal.mist, 0.3)
  ctx.lineWidth = s * 1.6
  ctx.beginPath()
  ctx.rect(x + lean / 2, 0, inward * tw * 2, gy)
  ctx.clip()
  trunkPath(ctx, x, lean, tw, 0.5, gy)
  ctx.stroke()
  ctx.restore()
}

function paintShelves(ctx: Ctx, h: number, i: number, x: number, lean: number, reach: number, gy: number): void {
  for (let k = 0; k < 1 + Math.round(hash01(i * 19 + 3)); k++) {
    const sy = h * (0.45 + hash01(i * 13 + k * 5) * 0.12 + k * 0.07)
    const sx = x + lean * (1 - sy / gy) + reach
    const r = s * (2.5 + hash01(i * 17 + k) * 3.5)
    const color = (i + k) % 2 ? pal.mushroomB : pal.mushroomA
    ctx.fillStyle = lerpHex(color, pal.trunk, 0.25)
    ctx.beginPath()
    ctx.ellipse(sx, sy, r, r * 0.42, 0, Math.PI, 0)
    ctx.fill()
    shelves.push([sx, sy, color])
  }
}

function paintNearTrunks(ctx: Ctx, w: number, h: number, ground: Edge): Point[] {
  const n = Math.max(2, Math.round(w / (s * 120)) + 1)
  const near: Point[] = []
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const x = s * 3 + (w - s * 6) * u + (i === 0 || i === n - 1 ? 0 : (hash01(i * 3 + 200) - 0.5) * s * 30)
    const tw = s * (17 + hash01(i * 5 + 201) * 7)
    const lean = (0.5 - u) * s * 12
    const gy = ground(x)
    const inward = x < w * 0.6 ? 1 : -1
    near.push([x, tw])
    ctx.fillStyle = pal.trunk
    ctx.strokeStyle = pal.trunk
    trunkPath(ctx, x, lean, tw, 0.5, gy)
    ctx.fill()
    drawBranch(ctx, x + lean * 0.75, h * (0.2 + hash01(i * 7 + 202) * 0.12), inward > 0 ? -0.45 : Math.PI + 0.45, s * 30, s * 3, 3, i + 40, hash01)
    ctx.lineWidth = tw * 0.16
    for (const dir of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(x + dir * tw * 0.4, gy - s * 2)
      ctx.quadraticCurveTo(x + dir * tw * 0.9, gy - s, x + dir * tw * (1.2 + hash01(i * 9 + dir) * 0.5), gy + s * 3)
      ctx.stroke()
    }
    paintBark(ctx, h, x, lean, tw, gy, inward)
    paintShelves(ctx, h, i, x, lean, inward * tw * 0.42, gy)
  }
  return near
}

function paintFloor(ctx: Ctx, w: number, h: number, ground: Edge): void {
  fillBelow(ctx, w, h, ground, pal.trunk)
  ctx.strokeStyle = pal.trunk
  ctx.lineWidth = Math.max(0.7, s * 0.7)
  ctx.beginPath()
  for (let x = 0, i = 0; x <= w; x += s * 3.4, i++) {
    const gy = ground(x) + s
    for (let k = -1; k <= 1; k++) {
      ctx.moveTo(x, gy)
      ctx.quadraticCurveTo(x + k * s * 0.8, gy - s * 2.5, x + k * s * (1.8 + hash01(i * 3 + k) * 1.5), gy - s * (3.5 + hash01(i * 5 + k + 9) * 3.5))
    }
  }
  ctx.stroke()
}

function paintMushrooms(ctx: Ctx, w: number, ground: Edge): void {
  const n = Math.max(2, Math.round(w / (s * 62)))
  for (let i = 0; i < n; i++) {
    const cx = ((i + 0.25 + hash01(i * 3 + 500) * 0.5) / n) * w
    const [main, other] = i % 2 ? [pal.mushroomB, pal.mushroomA] : [pal.mushroomA, pal.mushroomB]
    const count = 3 + Math.floor(hash01(i * 5 + 501) * 3)
    const caps = Array.from({ length: count }, (_, j): [number, number, number, string] => [
      cx + (j - (count - 1) / 2) * s * 5.5 + (hash01(i * 7 + j * 3) - 0.5) * s * 3,
      s * (2.2 + hash01(i * 11 + j * 5) * 3.6),
      (hash01(i * 13 + j * 7) - 0.5) * 0.5,
      j % 3 === 2 ? other : main,
    ])
    caps.sort((a, b) => b[1] - a[1])
    for (const [x, r, tilt, color] of caps) drawMushroom(ctx, x, ground(x) + s * 1.5, r, tilt, color)
    clusters.push([cx, ground(cx) - s * 5, main])
  }
}

function paintSwags(ctx: Ctx, w: number): void {
  ctx.strokeStyle = pal.vine
  ctx.lineWidth = Math.max(0.7, s * 0.8)
  for (let i = 0; i < Math.round(w / (s * 70)); i++) {
    const x0 = (i + hash01(i * 3 + 300) * 0.5) * s * 70
    const span = s * (30 + hash01(i * 5 + 301) * 30)
    ctx.beginPath()
    ctx.moveTo(x0, s * 8)
    ctx.quadraticCurveTo(x0 + span / 2, s * (26 + hash01(i * 7 + 302) * 22), x0 + span, s * 8)
    ctx.stroke()
  }
}

function paintFront(w: number, h: number, scale: number): [HTMLCanvasElement, Point[]] {
  const [c, ctx] = offscreenLayer(w, h, scale)
  if (!ctx) return [c, []]
  const ground: Edge = (x) => h - s * (10 + 3 * layeredWave(x / (s * 70), 0.37))
  const near = paintNearTrunks(ctx, w, h, ground)
  drawCanopy(ctx, w, (x) => s * (11 + 6 * layeredWave(x / (s * 45), 0.13)), pal.trunk, 700)
  paintSwags(ctx, w)
  paintFloor(ctx, w, h, ground)
  paintMushrooms(ctx, w, ground)
  return [c, near]
}

function buildVines(w: number, near: Point[]): Vine[] {
  const n = Math.max(3, Math.round(w / (s * 40)))
  const out: Vine[] = []
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.2 + hash01(i * 3 + 20) * 0.6) / n) * w
    if (near.some(([nx, tw]) => Math.abs(nx - x) < tw * 0.5 + s * 4)) continue
    const glow = pal.fruits[i % pal.fruits.length]
    out.push({ x, len: s * (14 + Math.pow(hash01(i * 5 + 33), 1.5) * 52), r: s * (1.7 + hash01(i * 7 + 5) * 1.3), petal: lerpHex(glow, pal.trunk, 0.2), core: lighten(glow, 0.6), glow, phase: i * 1.3, at: [x, 0] })
  }
  return out
}

function buildFog(w: number, scale: number, n: number, y0: number, band: number, k: number): DriftSprite[] {
  return Array.from({ length: n }, (_, i) => {
    const cw = Math.min(w, s * 260) * (0.7 + hash01(i * 23 + k) * 0.5)
    const ch = s * (34 + hash01(i * 29 + k) * 20)
    return { img: tintLayer(cloudMask(cw, ch, scale, hash01, i + k, 22, 0.3), pal.mist), w: cw, h: ch, y: y0 + (i / n) * band - ch / 2, x0: hash01(i * 31 + k) * (w + cw), speed: s * (1.2 + hash01(i * 37 + k) * 1.6) * (i % 2 ? -1 : 1) }
  })
}

function build(w: number, h: number, scale: number): void {
  built = props.scene
  size = [w, h, scale]
  pal = palette(props.scene)
  s = Math.min(w, h) / 140
  clusters = []
  shelves = []
  back = paintBack(w, h, scale)
  const [layer, near] = paintFront(w, h, scale)
  front = layer
  vines = buildVines(w, near)
  const fogN = Math.ceil(w / (s * 130)) + 1
  midFog = buildFog(w, scale, fogN, h * 0.5, h * 0.22, 10)
  lowFog = buildFog(w, scale, fogN + 1, h - s * 26, s * 18, 60)
  flies = Math.round((w * h) / (s * s * 1700))
  sprites.clear()
  for (const color of [pal.mushroomA, pal.mushroomB, pal.firefly, pal.fireflyAlt, ...pal.fruits]) {
    const rgb = parseHex(color)
    if (rgb && !sprites.has(color)) sprites.set(color, createRadialSprite(64, rgb, [[0, 0.5], [0.35, 0.16], [1, 0]]))
  }
}

function glow(ctx: Ctx, color: string, x: number, y: number, r: number, alpha: number): void {
  const sprite = sprites.get(color)
  if (!sprite) return
  ctx.globalAlpha = clamp01(alpha)
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2)
}

function drawBloom(ctx: Ctx, x: number, y: number, r: number, petal: string, core: string): void {
  ctx.fillStyle = petal
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.bezierCurveTo(x + r * 0.9, y + r * 0.3, x + r * 0.8, y + r * 1.6, x + r * 1.4, y + r * 2.6)
  ctx.quadraticCurveTo(x + r * 0.7, y + r * 2.3, x + r * 0.45, y + r * 2.9)
  ctx.quadraticCurveTo(x, y + r * 2.3, x - r * 0.45, y + r * 2.9)
  ctx.quadraticCurveTo(x - r * 0.7, y + r * 2.3, x - r * 1.4, y + r * 2.6)
  ctx.bezierCurveTo(x - r * 0.8, y + r * 1.6, x - r * 0.9, y + r * 0.3, x, y)
  ctx.fill()
  ctx.fillStyle = core
  fillCircle(ctx, x, y + r * 3, r * 0.32)
  ctx.fillStyle = pal.vine
  fillCircle(ctx, x, y + r * 0.2, r * 0.5)
}

function drawVines(ctx: Ctx, t: number): void {
  const y0 = s * 6
  ctx.strokeStyle = pal.vine
  ctx.lineWidth = Math.max(0.7, s * 0.8)
  for (const v of vines) {
    const sway = Math.sin(t * 0.5 + v.phase) * s * (1 + v.len / (s * 22))
    const top = { x: v.x, y: y0 }
    const bend = { x: v.x + sway * 0.3, y: y0 + v.len * 0.55 }
    const tip = { x: v.x + sway, y: y0 + v.len }
    ctx.beginPath()
    ctx.moveTo(top.x, top.y)
    ctx.quadraticCurveTo(bend.x, bend.y, tip.x, tip.y)
    ctx.stroke()
    ctx.fillStyle = pal.vine
    for (let k = 1; k * s * 7 < v.len - s * 4; k++) {
      const leaf = quadPoint(top, bend, tip, (k * s * 7) / v.len)
      const dir = k % 2 ? 1 : -1
      ctx.beginPath()
      ctx.ellipse(leaf.x + dir * s * 1.3, leaf.y + s * 0.6, s * 1.6, s * 0.7, dir * 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
    drawBloom(ctx, tip.x, tip.y, v.r, v.petal, v.core)
    v.at = [tip.x, tip.y + v.r * 2.8]
  }
}

function drawLights(ctx: Ctx, w: number, h: number, t: number): void {
  ctx.globalCompositeOperation = 'lighter'
  clusters.forEach(([x, y, color], i) => glow(ctx, color, x, y, s * 26, 0.5 + 0.12 * Math.sin(t * 0.8 + i * 2)))
  shelves.forEach(([x, y, color], i) => glow(ctx, color, x, y + s * 2, s * 9, 0.45 + 0.1 * Math.sin(t * 0.7 + i)))
  vines.forEach((v, i) => glow(ctx, v.glow, v.at[0], v.at[1], s * 12, 0.5 + 0.2 * Math.sin(t * 1.1 + i * 2)))
  for (let i = 0; i < flies; i++) {
    const x = hash01(i * 3 + 50) * w + s * 10 * Math.sin(t * 0.21 + i * 1.7) + s * 4 * Math.sin(t * 0.53 + i)
    const y = h * (0.2 + hash01(i * 5 + 70) * 0.62) + s * 7 * Math.sin(t * 0.27 + i * 2.3)
    const a = Math.pow(Math.max(0, Math.sin(t * (0.7 + hash01(i * 7 + 80) * 0.6) + i * 2.2)), 3)
    const color = i % 4 === 0 ? pal.fireflyAlt : pal.firefly
    glow(ctx, color, x, y, s * 4, a * 0.9)
    ctx.globalAlpha = a
    ctx.fillStyle = color
    fillCircle(ctx, x, y, Math.max(0.6, s * 0.55))
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function wispAt(w: number, h: number, t: number): (lag: number) => Point {
  return (lag) => [w * (0.5 + 0.3 * Math.sin((t - lag) * 0.23)), h * (0.62 + 0.12 * Math.sin((t - lag) * 0.37 + 1)) + s * 3 * Math.sin((t - lag) * 1.7)]
}

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

useElementCanvas(canvasRef, {
  init(w, h, _now, scale) {
    build(w, h, scale)
  },
  draw(ctx, w, h, now, reduced) {
    if (built !== props.scene) build(...size)
    const t = reduced ? STATIC_T : now / 1000
    ctx.clearRect(0, 0, w, h)
    if (back) ctx.drawImage(back, 0, 0, w, h)
    drawDrift(ctx, midFog, w, t, 0.5)
    if (front) ctx.drawImage(front, 0, 0, w, h)
    drawVines(ctx, t)
    drawLights(ctx, w, h, t)
    drawDrift(ctx, lowFog, w, t, 0.7)
    drawWisp(ctx, wispAt(w, h, t), s * 0.8, pal.wisp)
  },
})
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
