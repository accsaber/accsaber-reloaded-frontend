export function cell(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  ps: number,
  color: string,
) {
  ctx.fillStyle = color
  ctx.fillRect(col * ps, row * ps, ps, ps)
}

export function drawDitheredBands(
  ctx: CanvasRenderingContext2D,
  cols: number,
  ps: number,
  colors: string[],
  fromRow: number,
  toRow: number,
) {
  const bandRows = (toRow - fromRow) / colors.length
  for (let b = 0; b < colors.length; b++) {
    const y0 = fromRow + Math.floor(b * bandRows)
    const y1 = b === colors.length - 1 ? toRow + 5 : fromRow + Math.floor((b + 1) * bandRows)
    ctx.fillStyle = colors[b]
    ctx.fillRect(0, y0 * ps, cols * ps, (y1 - y0) * ps)
    if (b > 0) {
      for (let col = 0; col < cols; col++) {
        if ((col * 7 + y0 * 13) % 19 < 8) cell(ctx, col, y0, ps, colors[b - 1])
        if ((col * 11 + y0 * 5) % 19 < 8) cell(ctx, col, y0 + 1, ps, colors[b - 1])
      }
    }
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

export function bayer4(x: number, y: number): number {
  return BAYER[(y & 3) * 4 + (x & 3)]
}

export const PIXEL_HEART = ['a.b', 'aab', '.b.']
export const PIXEL_HEART_BIG = ['.a.b.', 'aaabb', '.aab.', '..b..']

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: string[],
  x: number,
  y: number,
  colors: Record<string, string>,
  ps = 1,
) {
  const left = Math.round(x)
  const top = Math.round(y)
  sprite.forEach((line, r) => {
    for (let q = 0; q < line.length; q++) {
      if (line[q] === '.') continue
      ctx.fillStyle = colors[line[q]]
      ctx.fillRect(left + q * ps, top + r * ps, ps, ps)
    }
  })
}

export function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

export function drawBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  q: number,
  sparks: number,
  reachX: number,
  reachY: number,
  color: string,
) {
  ctx.globalAlpha = 1 - q * q
  for (let i = 0; i < sparks; i++) {
    const angle = -Math.PI / 2 + (i - (sparks - 1) / 2) * 0.7
    block(ctx, x + Math.cos(angle) * q * reachX, y + Math.sin(angle) * q * reachY, 1, 1, color)
  }
  ctx.globalAlpha = 1
}
