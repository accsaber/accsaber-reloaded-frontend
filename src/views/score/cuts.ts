import type { PlayNote, PlayTimeline } from '@/types/api/plays'
import { formatFixed } from '@/utils/formatters'

export const HANDS = ['Left Hand', 'Right Hand']
export const HAND_TOKENS = ['--hand-left', '--hand-right']
export const HAND_COLORS = HAND_TOKENS.map((token) => `var(${token})`)
export const ROWS = [{ y: 2, name: 'Top' }, { y: 1, name: 'Middle' }, { y: 0, name: 'Bottom' }]
export const COLUMNS = [0, 1, 2, 3]
export const DIRECTION_TURNS = [180, 0, 90, 270, 135, 225, 45, 315, 0]
export const DOT = 8
export const SWING_MISSING = 'Data missing, used an outdated version of the AccSaber plugin.'

export const BEST_CUT = 115
const ACCURACY_DECIMALS = 5
const NOTES_TO_DOUBLE = [2, 4, 8]
const RIGHTWARD = [1, -1, 0, 0, 1, 1, -1, -1, 0]
const UPWARD = [0, 0, 1, -1, 0, 0, 0, 0, 0]

export type Section = [from: number, to: number]

export interface AverageCut {
  offset: number | null
  tilt: number | null
}

export interface NotePair {
  note: PlayNote
  other: PlayNote
}

interface ScoredNote {
  note: PlayNote
  score: number
  best: number
}

export interface GridPosition {
  hand: number
  x: number
  y: number
}

export function cutPoints({ pre = 0, center = 0, post = 0 }: PlayNote): number {
  return pre + center + post
}

export function lostPoints(note: PlayNote): number {
  return BEST_CUT - cutPoints(note)
}

export function isHit(note: PlayNote): boolean {
  return note.type === 'normal'
}

export function averageOf(notes: PlayNote[], value: (note: PlayNote) => number | undefined = cutPoints): number | null {
  const values = notes.flatMap((note) => (isHit(note) ? (value(note) ?? []) : []))
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null
}

export function accuracyOf(notes: PlayNote[]): number | null {
  return notes.length ? Number((notes.reduce((sum, note) => sum + cutPoints(note), 0) / (notes.length * BEST_CUT)).toFixed(ACCURACY_DECIMALS)) : null
}

function scoreMultiplier() {
  let level = 0
  let progress = 0
  return {
    next() {
      if (++progress === NOTES_TO_DOUBLE[level]) {
        level++
        progress = 0
      }
      return 2 ** level
    },
    drop() {
      level = Math.max(0, level - 1)
      progress = 0
    },
  }
}

export function scoreNotes(notes: PlayNote[], timeline: PlayTimeline | undefined): ScoredNote[] {
  const played = scoreMultiplier()
  const perfect = scoreMultiplier()
  const breaks = [...(timeline?.bombHits ?? []), ...(timeline?.wallHits ?? [])].sort((a, b) => a - b)
  let broken = 0
  return notes.map((note) => {
    for (; breaks[broken] <= (note.time ?? 0); broken++) played.drop()
    if (!isHit(note)) played.drop()
    return { note, score: isHit(note) ? cutPoints(note) * played.next() : 0, best: BEST_CUT * perfect.next() }
  })
}

export function scoredAccuracy(scored: ScoredNote[]): number | null {
  return scored.length ? scored.reduce((sum, { score }) => sum + score, 0) / scored.reduce((sum, { best }) => sum + best, 0) : null
}

export function pointsGained({ note, other }: NotePair): number {
  return cutPoints(note) - cutPoints(other)
}

export function isAt(box: GridPosition, { hand, x, y }: GridPosition): boolean {
  return box.hand === hand && box.x === x && box.y === y
}

export function inSection({ time = 0 }: PlayNote, section: Section | null): boolean {
  return !section || (time >= section[0] && time <= section[1])
}

function offsetAlong({ direction, swing }: PlayNote, signs: number[]): number | undefined {
  return swing && signs[direction] ? swing.offset * signs[direction] : undefined
}

export function swingMissing(notes: PlayNote[]): boolean {
  const hits = notes.filter(isHit)
  return hits.length > 0 && !hits.some((note) => note.swing)
}

function withUnit(value: number | null, decimals: number, unit: string): string {
  return value == null ? '–' : `${formatFixed(Math.abs(value), decimals)}${unit}`
}

function withSide(value: number | null, decimals: number, unit: string, [above, below]: [string, string]): string {
  const text = withUnit(value, decimals, unit)
  return value == null || !Number(value.toFixed(decimals)) ? text : `${text} ${value < 0 ? below : above}`
}

export function averageCut(notes: PlayNote[], offset = averageOf(notes, ({ swing }) => swing?.offset)): AverageCut {
  return { offset, tilt: averageOf(notes, ({ swing }) => swing?.angle) }
}

export function leanOf(notes: PlayNote[]): { lean: number | null; sideways: boolean } {
  const rightward = averageOf(notes, (note) => offsetAlong(note, RIGHTWARD))
  return { lean: rightward ?? averageOf(notes, (note) => offsetAlong(note, UPWARD)), sideways: rightward == null }
}

function offCenterText(notes: PlayNote[]): string {
  const size = withUnit(averageOf(notes, ({ swing }) => swing && Math.abs(swing.offset)), 1, ' mm')
  const distance = `${size} off center`
  const { lean, sideways } = leanOf(notes)
  if (lean == null || !Number(lean.toFixed(1))) return distance
  const side = withSide(lean, 1, ' mm', sideways ? ['high', 'low'] : ['right', 'left'])
  return side.startsWith(size) ? side.replace(size, distance) : `${distance} (${side})`
}

function angleText(notes: PlayNote[]): string {
  return withUnit(averageOf(notes, ({ swing }) => swing?.angle == null ? undefined : Math.abs(swing.angle)), 1, '°')
}

function timingText(notes: PlayNote[]): string {
  return withSide(averageOf(notes, ({ swing }) => swing?.timing), 0, ' ms', ['early', 'late'])
}

function speedText(notes: PlayNote[]): string {
  return withUnit(averageOf(notes, ({ swing }) => swing && swing.speed / 100), 1, ' m/s')
}

export function pointsText(notes: PlayNote[]): string {
  const parts = (['pre', 'center', 'post'] as const).map((part) => averageOf(notes, (note) => note[part]))
  return parts.every((points) => points == null) ? formatFixed(null, 1) : parts.map((points) => formatFixed(points, 1)).join(' + ')
}

export function swingLines(notes: PlayNote[]): string[] {
  if (!notes.some(isHit)) return []
  if (swingMissing(notes)) return [SWING_MISSING]
  return [offCenterText(notes), [angleText, timingText, speedText].map((text) => text(notes)).join(', ')]
}
