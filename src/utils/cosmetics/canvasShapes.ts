import type { BorderShapePathValue } from '@/types/cosmetics/border'

export type Ctx = CanvasRenderingContext2D

export type Point = [number, number]

export type Projector = (x: number, y: number, z: number) => Point

export function makeProjector(cx: number, vy: number, focal: number): Projector {
  return (x, y, z) => [cx + (x * focal) / z, vy + (y * focal) / z]
}

export function sceneUnit(w: number, h: number): number {
  return Math.min(h / 200, w / 500)
}

export function flickerNoise(t: number, k: number): number {
  return 0.5 + 0.5 * Math.sin(t * 7.3 * k + 1.7) * Math.sin(t * 3.1 * k + 0.4)
}

export function cyc(t: number, p: number): number {
  return ((t % p) + p) % p / p
}

export function win(c: number, a: number, b: number): number {
  return c >= a && c < b ? (c - a) / (b - a) : -1
}

export function lazyPath(d: string): () => Path2D {
  let path: Path2D | null = null
  return () => (path ??= new Path2D(d))
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number): void {
  if (r <= 0) return
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
}

export function fillCircle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

export function fillPoly(ctx: Ctx, pts: Point[]) {
  if (!pts.length) return
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.fill()
}

function applySvgTransform(g: Ctx, transform: string | undefined): void {
  if (!transform) return
  for (const m of transform.matchAll(/(translate|scale)\(([^)]*)\)/g)) {
    const [a, b] = m[2].trim().split(/[\s,]+/).map(Number)
    if (m[1] === 'translate') g.translate(a, b ?? 0)
    else g.scale(a, b ?? a)
  }
}

export function paintShapePaths(
  g: Ctx,
  paths: BorderShapePathValue[],
  colorOf: (ref: string | undefined) => string | null,
  opacity = true,
  minWidth = 0,
): void {
  for (const p of paths) {
    const fill = colorOf(p.fill)
    const stroke = colorOf(p.stroke)
    if (!fill && !stroke) continue
    const path = new Path2D(p.d)
    g.save()
    applySvgTransform(g, p.transform)
    if (fill) {
      g.globalAlpha = opacity ? (p.fillOpacity ?? 1) : 1
      g.fillStyle = fill
      g.fill(path)
    }
    if (stroke) {
      g.globalAlpha = opacity ? (p.strokeOpacity ?? 1) : 1
      g.strokeStyle = stroke
      g.lineWidth = Math.max(p.strokeWidth ?? 1, minWidth)
      g.lineCap = p.strokeLinecap ?? 'butt'
      g.lineJoin = p.strokeLinejoin ?? 'miter'
      g.stroke(path)
    }
    g.restore()
  }
}
