import type { Section } from './cuts'
import { formatChartDuration } from '@/utils/chartMetadata'

export const AXIS_WIDTH = 56
export const AXIS_END = 8

export interface TimelineLine {
  label: string
  token: string
  width: number
  points: { x: number; y: number }[]
}

export function formatSongTime(seconds: number): string {
  return formatChartDuration(seconds) ?? '0:00'
}

export function formatSection([from, to]: Section): string {
  return `${formatSongTime(from)} to ${formatSongTime(to)}`
}
