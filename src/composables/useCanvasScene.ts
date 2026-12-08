import { onMounted, onUnmounted, watch, type Ref } from 'vue'
import { useReducedMotion, useStillItems } from '@/composables/useReducedMotion'
import { useRenderLoop } from '@/composables/useRenderLoop'
import { observeSize, observeVisible } from '@/utils/observe'

export interface CanvasScene {
  animated?: boolean
  game?: boolean
  fps?: number
  init?: (w: number, h: number, nowMs: number, scale: number) => void
  resize?: (w: number, h: number, nowMs: number, scale: number) => void
  draw: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    nowMs: number,
    reduced: boolean,
  ) => void
}

const OVERSCAN_BUDGET = 2
const LANDSCAPE_RATIO = 3 / 2
const FRAME_SLACK_MS = 1

interface SceneBox {
  w: number
  h: number
  scale: number
  x?: number
  pixel?: boolean
}

export function deviceScale(): number {
  return Math.min(window.devicePixelRatio, 2)
}

function elementBox(canvas: HTMLCanvasElement): SceneBox {
  const box = { w: canvas.clientWidth, h: canvas.clientHeight, scale: deviceScale() }
  const cells = parseFloat(canvas.closest('[data-fx-pixel]')?.getAttribute('data-fx-pixel') ?? '')
  if (!(cells > 0)) return box
  const cell = Math.max(1, Math.round((box.w * box.scale) / cells))
  return { ...box, scale: box.scale / cell, pixel: true }
}

function keepLinesWhole(ctx: CanvasRenderingContext2D): void {
  const native = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'lineWidth')
  if (!native?.set || Object.prototype.hasOwnProperty.call(ctx, 'lineWidth')) return
  const write = native.set
  Object.defineProperty(ctx, 'lineWidth', {
    get: native.get,
    set(this: CanvasRenderingContext2D, width: number) {
      const m = this.getTransform()
      write.call(this, Math.max(width, 1 / Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))))
    },
  })
}

function inlineHost(canvas: HTMLCanvasElement): HTMLElement | null {
  return canvas.closest('[data-fx-inline]')
}

function inlineZoom(host: HTMLElement): number {
  const zoom = parseFloat(host.getAttribute('data-fx-inline') ?? '')
  return Number.isFinite(zoom) && zoom > 0 ? zoom : 1
}

function useSceneCanvas(
  canvasRef: Ref<HTMLCanvasElement | null>,
  scene: CanvasScene,
  measure: (canvas: HTMLCanvasElement) => SceneBox,
): void {
  const reduced = scene.game ? useReducedMotion() : useStillItems()
  const stops: Array<() => void> = []
  let ctx: CanvasRenderingContext2D | null = null
  let staticHost = false
  let logicalW = 0
  let logicalH = 0
  let logicalScale = 0
  let logicalX = 0
  let lastFrame = 0
  let initialized = false
  let pendingLayout = 0
  let onScreen = true

  function isStatic(): boolean {
    return staticHost || reduced.value
  }

  function render(now: number) {
    if (ctx && logicalW > 0 && logicalH > 0) scene.draw(ctx, logicalW, logicalH, now, isStatic())
  }

  const frameGap = scene.fps ? 1000 / scene.fps - FRAME_SLACK_MS : 0

  const loop = useRenderLoop((now) => {
    if (now - lastFrame < frameGap) return
    lastFrame = now
    render(now)
  }, () => onScreen && scene.animated !== false && !isStatic())

  function layout() {
    const canvas = canvasRef.value
    if (!canvas) return
    const { w, h, scale, x = 0, pixel } = measure(canvas)
    if (w <= 0 || h <= 0) return
    if (w === logicalW && h === logicalH && scale === logicalScale && x === logicalX) return
    canvas.width = (w - x * 2) * scale
    canvas.height = h * scale
    ctx = canvas.getContext('2d')
    if (ctx && pixel) keepLinesWhole(ctx)
    ctx?.setTransform(scale, 0, 0, scale, -x * scale, 0)
    logicalW = w
    logicalH = h
    logicalScale = scale
    logicalX = x
    const now = performance.now()
    if (initialized) (scene.resize ?? scene.init)?.(w, h, now, scale)
    else scene.init?.(w, h, now, scale)
    initialized = true
    if (isStatic() || scene.animated === false) render(now)
  }

  function scheduleLayout() {
    if (pendingLayout) return
    pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0
      layout()
    })
  }

  watch(reduced, () => {
    if (isStatic()) render(performance.now())
    else loop.start()
  })

  onMounted(() => {
    const canvas = canvasRef.value
    if (!canvas) return
    staticHost = !!canvas.closest('[data-fx-static]')
    layout()
    stops.push(
      observeSize(canvas, scheduleLayout),
      observeVisible(canvas, (visible) => {
        onScreen = visible
        if (visible) loop.start()
      }),
    )
    loop.start()
  })

  onUnmounted(() => {
    loop.stop()
    if (pendingLayout) cancelAnimationFrame(pendingLayout)
    pendingLayout = 0
    for (const stop of stops) stop()
  })
}

export function useBackdropCanvas(
  canvasRef: Ref<HTMLCanvasElement | null>,
  scene: CanvasScene,
): void {
  useSceneCanvas(canvasRef, scene, (canvas) => {
    const host = inlineHost(canvas)
    if (host) {
      const zoom = inlineZoom(host)
      return {
        w: canvas.clientWidth * zoom,
        h: canvas.clientHeight * zoom,
        scale: deviceScale() / zoom,
      }
    }
    const view = canvas.clientWidth
    const h = canvas.clientHeight
    const w = canvas.closest('[data-fx-landscape]') ? Math.max(view, h * LANDSCAPE_RATIO) : view
    const overscan = (w * h) / (window.innerWidth * window.innerHeight)
    return {
      w,
      h,
      scale: deviceScale() * Math.min(1, Math.sqrt(OVERSCAN_BUDGET / overscan)),
      x: (w - view) / 2,
    }
  })
}

export function useElementCanvas(
  canvasRef: Ref<HTMLCanvasElement | null>,
  scene: CanvasScene,
): void {
  useSceneCanvas(canvasRef, scene, elementBox)
}
