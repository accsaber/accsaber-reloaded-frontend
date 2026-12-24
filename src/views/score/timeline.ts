import type { PlayNote, PlayTimeline } from '@/types/api/plays'
import { MISTAKES, type MistakeKey } from '@/utils/attempts'
import { formatChartDuration } from '@/utils/chartMetadata'
import { formatDuration } from '@/utils/formatters'
import { HAND_TOKENS, HANDS, type Section } from './cuts'

export const AXIS_WIDTH = 56
export const AXIS_END = 8

export interface TimelinePoint {
  x: number
  y: number
}

export interface TimelineLine {
  label: string
  token: string
  width: number
  points: TimelinePoint[]
}

export type MarkKey = MistakeKey | 'pauses'

export interface TimelineMark {
  key: MarkKey
  time: number
  token: string
  label: string
}

const NAMES = Object.fromEntries(MISTAKES.map(({ key, one }) => [key, one])) as Record<MistakeKey, string>

function toMark(key: MarkKey, time: number, name: string, whose?: string, hand?: number): TimelineMark {
  const text = hand == null ? name : `${HANDS[hand].toLowerCase()} ${name}`
  return {
    key,
    time,
    token: hand == null ? '--text-primary' : HAND_TOKENS[hand],
    label: whose ? `${whose}: ${text}` : text[0].toUpperCase() + text.slice(1),
  }
}

export function marksOf(notes: PlayNote[], timeline: PlayTimeline | undefined, whose?: string): TimelineMark[] {
  return [
    ...notes.flatMap(({ type, time, hand }) => {
      if (type === 'normal' || time == null) return []
      const key = type === 'miss' ? 'misses' : 'badCuts'
      return toMark(key, time, NAMES[key], whose, hand)
    }),
    ...(['bombHits', 'wallHits'] as const).flatMap((key) => (timeline?.[key] ?? []).map((time) => toMark(key, time, NAMES[key], whose))),
    ...(timeline?.pauses ?? []).map(({ time, duration }) =>
      toMark('pauses', time, `paused for ${formatDuration(Math.ceil(duration) * 1000, { seconds: true })}`, whose)),
  ]
}

export function formatSongTime(seconds: number): string {
  return formatChartDuration(seconds) ?? '0:00'
}

export function formatSection([from, to]: Section): string {
  return `${formatSongTime(from)} to ${formatSongTime(to)}`
}
