import type { PlayNote, PlayTimeline } from '@/types/api/plays'
import { MISTAKES, type MistakeKey } from '@/utils/attempts'
import { formatChartDuration } from '@/utils/chartMetadata'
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

export interface TimelineMark {
  key: MistakeKey
  time: number
  token: string
  label: string
}

const NAMES = Object.fromEntries(MISTAKES.map(({ key, one }) => [key, one])) as Record<MistakeKey, string>

function toMark(key: MistakeKey, time: number, whose?: string, hand?: number): TimelineMark {
  const text = hand == null ? NAMES[key] : `${HANDS[hand].toLowerCase()} ${NAMES[key]}`
  return {
    key,
    time,
    token: hand == null ? '--text-primary' : HAND_TOKENS[hand],
    label: whose ? `${whose}: ${text}` : text[0].toUpperCase() + text.slice(1),
  }
}

export function marksOf(notes: PlayNote[], timeline: PlayTimeline | undefined, whose?: string): TimelineMark[] {
  return [
    ...notes.flatMap(({ type, time, hand }) =>
      type === 'normal' || time == null ? [] : toMark(type === 'miss' ? 'misses' : 'badCuts', time, whose, hand)),
    ...(['bombHits', 'wallHits'] as const).flatMap((key) => (timeline?.[key] ?? []).map((time) => toMark(key, time, whose))),
  ]
}

export function formatSongTime(seconds: number): string {
  return formatChartDuration(seconds) ?? '0:00'
}

export function formatSection([from, to]: Section): string {
  return `${formatSongTime(from)} to ${formatSongTime(to)}`
}
