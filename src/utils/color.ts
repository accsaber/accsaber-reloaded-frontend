import { clamp } from '@/utils/math'
export function brightenRgb(rgb: string, amount: number): string {
  const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (!match) return rgb
  const r = Math.min(255, Math.round(Number(match[1]) + amount))
  const g = Math.min(255, Math.round(Number(match[2]) + amount))
  const b = Math.min(255, Math.round(Number(match[3]) + amount))
  return `rgb(${r}, ${g}, ${b})`
}

export type RGB = [number, number, number]

type RGBA = [number, number, number, number]

const PARSED_LIMIT = 4096
const parsed = new Map<string, RGBA | null>()

function parseRgba(hex: string): RGBA | null {
  const hit = parsed.get(hex)
  if (hit !== undefined) return hit
  const rgba = readRgba(hex)
  if (parsed.size >= PARSED_LIMIT) parsed.clear()
  parsed.set(hex, rgba)
  return rgba
}

function readRgba(hex: string): RGBA | null {
  const m = hex.match(/^#([0-9a-fA-F]{3,8})$/)
  if (!m) return null
  let s = m[1]
  if (s.length === 3 || s.length === 4) s = s.split('').map((c) => c + c).join('')
  if (s.length !== 6 && s.length !== 8) return null
  const alpha = s.length === 8 ? parseInt(s.slice(6, 8), 16) / 255 : 1
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16), alpha]
}

export function parseHex(hex: string): RGB | null {
  const rgba = parseRgba(hex)
  return rgba ? [rgba[0], rgba[1], rgba[2]] : null
}

export function toHex(rgb: RGB): string {
  return '#' + rgb
    .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
    .join('')
}

export function hueOf(hex: string): number | null {
  const rgb = parseHex(hex)
  if (!rgb) return null
  const [r, g, b] = rgb.map((v) => v / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  if (d === 0) return null
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}

export function darken(hex: string, factor: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  return toHex([rgb[0] * (1 - factor), rgb[1] * (1 - factor), rgb[2] * (1 - factor)])
}

export function lighten(hex: string, factor: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  return toHex([
    rgb[0] + (255 - rgb[0]) * factor,
    rgb[1] + (255 - rgb[1]) * factor,
    rgb[2] + (255 - rgb[2]) * factor,
  ])
}

export function lerpHex(a: string, b: string, t: number, keepAlpha = false): string {
  const ar = parseRgba(a)
  const br = parseRgba(b)
  if (!ar || !br) return t < 0.5 ? a : b
  const mix = (i: number) => ar[i] + (br[i] - ar[i]) * t
  const alpha = mix(3)
  if (keepAlpha && alpha < 1) {
    return `rgba(${Math.round(mix(0))},${Math.round(mix(1))},${Math.round(mix(2))},${alpha.toFixed(3)})`
  }
  return toHex([mix(0), mix(1), mix(2)])
}

export function rgbLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

export function luminance(hex: string): number {
  const rgb = parseHex(hex)
  return rgb ? rgbLuminance(rgb[0], rgb[1], rgb[2]) : 0.5
}
