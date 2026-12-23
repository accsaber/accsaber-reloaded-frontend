import type { SortDirection } from '@/types/display'

export function formatRelativeDate(dateString: string, now = Date.now()): string {
  const then = new Date(dateString).getTime()
  const diffMs = now - then
  const seconds = Math.floor(diffMs / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)

  if (years > 0) return `${years}y ago`
  if (months > 0) return `${months}mo ago`
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'just now'
}

export function formatFullDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function isRecentDate(dateString: string, withinDays = 7): boolean {
  const days = (Date.now() - new Date(dateString).getTime()) / 86400000
  return days < withinDays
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
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  if (!opts.seconds) return `${minutes}m`
  return minutes > 0 ? `${minutes}m ${total % 60}s` : `${total % 60}s`
}

export function formatSortGlyph(direction: SortDirection | null): string {
  if (!direction) return '↕︎'
  return direction === 'asc' ? '↑' : '↓'
}
