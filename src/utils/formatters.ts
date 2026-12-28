import type { SortDirection } from '@/types/display'
import { DAY_MS, HOUR_MS } from '@/utils/constants'

const UNIT_MS = { y: 365 * DAY_MS, mo: 30 * DAY_MS, d: DAY_MS, h: HOUR_MS, m: 60_000, s: 1000 }

function splitTime(ms: number, units: (keyof typeof UNIT_MS)[]) {
  let left = Math.max(0, ms)
  return units.map((unit) => {
    const value = Math.floor(left / UNIT_MS[unit])
    left -= value * UNIT_MS[unit]
    return { value, text: `${value}${unit}` }
  })
}

export function formatRelativeDate(dateString: string, now = Date.now()): string {
  const largest = splitTime(now - new Date(dateString).getTime(), ['y', 'mo', 'd', 'h', 'm']).find(({ value }) => value)
  return largest ? `${largest.text} ago` : 'just now'
}

export function formatFullDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function daysSince(date: string): number {
  return Math.floor((Date.now() - Date.parse(date)) / DAY_MS)
}

export function isRecentDate(date: string): boolean {
  return daysSince(date) < 7
}

export function digitsOnly(value: string | number): string {
  return String(value).replace(/\D/g, '')
}

export function formatPlayCount(value: unknown): number {
  const plays = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return plays > 0 ? plays : 1
}

export function formatCents(cents: number, currency?: string | null): string {
  const amount = (cents / 100).toFixed(2)
  return currency && currency.toUpperCase() !== 'USD' ? `${amount} ${currency}` : `$${amount}`
}

export function parseNullableNumber(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : null
}

const EN_DASH = '–'

export function formatFixed(
  value: number | null | undefined,
  decimals: number,
  fallback = EN_DASH,
): string {
  if (value == null || !Number.isFinite(value)) return fallback
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatSigned(
  value: number | null | undefined,
  decimals: number,
  fallback = EN_DASH,
): string {
  if (value == null || !Number.isFinite(value)) return fallback
  const rounded = formatFixed(Math.abs(value), decimals)
  if (!Number(value.toFixed(decimals))) return rounded
  if (value > 0) return `+${rounded}`
  return `-${rounded}`
}

export function formatAccuracy(value: number | null | undefined, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return EN_DASH
  return `${(value * 100).toFixed(digits)}%`
}

export function formatOrdinal(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd']
  const mod = n % 100
  return `${n}${suffixes[(mod - 20) % 10] ?? suffixes[mod] ?? suffixes[0]}`
}

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return EN_DASH
  return value.toLocaleString()
}

export function formatPercent(value: number, decimals = 1): string {
  if (value >= 100) return '100'
  if (value <= 0) return '0'
  const formatted = value.toFixed(decimals)
  if (formatted === (100).toFixed(decimals)) {
    return (100 - Math.pow(10, -decimals)).toFixed(decimals)
  }
  if (formatted === (0).toFixed(decimals)) {
    for (let d = decimals + 1; d <= 10; d++) {
      const attempt = value.toFixed(d)
      if (parseFloat(attempt) > 0) return attempt
    }
  }
  return formatted
}

export function formatShortDate(value: string | null | undefined, fallback = EN_DASH): string {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

const DATE_TIME = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' } as const
const localDateTime = new Intl.DateTimeFormat(undefined, DATE_TIME)
const utcDateTime = new Intl.DateTimeFormat(undefined, { ...DATE_TIME, hourCycle: 'h23', timeZone: 'UTC' })

export function formatDateTime(at: string | number, utc = false): string {
  return utc ? `${utcDateTime.format(new Date(at))} UTC` : localDateTime.format(new Date(at))
}

const fullDateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function formatFullDateTime(at: string): string {
  return fullDateTime.format(new Date(at))
}

export function formatDuration(ms: number, opts: { seconds?: boolean; zero?: string } = {}): string {
  if (ms <= 0 && opts.zero) return opts.zero
  const parts = splitTime(ms, opts.seconds ? ['d', 'h', 'm', 's'] : ['d', 'h', 'm'])
  const largest = parts.findIndex(({ value }) => value)
  return parts.slice(largest).slice(0, 2).map(({ text }) => text).join(' ')
}

export function formatDays(days: number): string {
  return splitTime(days * DAY_MS, ['y', 'mo', 'd'])
    .filter(({ value }) => value)
    .map(({ text }) => text)
    .join(' ')
}

export function formatSortGlyph(direction: SortDirection | null): string {
  if (!direction) return '↕︎'
  return direction === 'asc' ? '↑' : '↓'
}
