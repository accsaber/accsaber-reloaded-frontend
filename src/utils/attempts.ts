import type { PlayEndType, PlayResponse } from '@/types/api/plays'
import type { ScoreResponse } from '@/types/api/users'
import { formatChartDuration } from '@/utils/chartMetadata'
import { formatCount, formatFixed } from '@/utils/formatters'

export interface Attempt {
  date: string
  score?: ScoreResponse
  play?: PlayResponse
}

export type AttemptSort = 'newest' | 'best' | 'worst'

export type AccuracyRange = [low: number, high: number]

export interface AttemptFilters {
  ends: PlayEndType[]
  fullCombo: boolean
  sort: AttemptSort
}

type AttemptKind = PlayEndType | 'pb' | 'previous-pb'

const MATCH_WINDOW_MS = 10_000

export const MISTAKES = [
  { key: 'misses', one: 'miss', many: 'misses' },
  { key: 'badCuts', one: 'bad cut', many: 'bad cuts' },
  { key: 'bombHits', one: 'bomb hit', many: 'bomb hits' },
  { key: 'wallHits', one: 'wall hit', many: 'wall hits' },
] as const

export type MistakeKey = (typeof MISTAKES)[number]['key']

export const END_LABELS: Record<PlayEndType, string> = {
  completed: 'Completed',
  restarted: 'Restarted',
  quit: 'Quit',
  failed: 'Failed',
}

function closest<T>(items: Iterable<T>, dateOf: (item: T) => string, date: string): T | undefined {
  const target = Date.parse(date)
  let found: T | undefined
  let smallest = MATCH_WINDOW_MS
  for (const item of items) {
    const gap = Math.abs(Date.parse(dateOf(item)) - target)
    if (gap > smallest || (found && gap === smallest)) continue
    found = item
    smallest = gap
  }
  return found
}

export function latestVersions(scores: ScoreResponse[]): ScoreResponse[] {
  const versions = new Map<string, ScoreResponse>()
  for (const score of scores) {
    const known = versions.get(score.timeSet)
    if (!known || score.active || (!known.active && score.createdAt > known.createdAt)) versions.set(score.timeSet, score)
  }
  return [...versions.values()]
}

export function mergeAttempts(scores: ScoreResponse[], plays: PlayResponse[]): Attempt[] {
  const unmatched = new Set(plays)
  const attempts: Attempt[] = latestVersions(scores).map((score) => {
    const play = closest(unmatched, (candidate) => candidate.endedAt, score.timeSet)
    if (play) unmatched.delete(play)
    return { date: score.timeSet, score, play }
  })
  for (const play of unmatched) attempts.push({ date: play.endedAt, play })
  return attempts.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

export function attemptCode(date: string): string {
  return Math.floor(Date.parse(date) / 1000).toString(36)
}

export function attemptOf(attempts: Attempt[], code: string): Attempt | undefined {
  return attempts.find((attempt) => attemptCode(attempt.date) === code)
}

function scoreLabel(score: ScoreResponse): string {
  if (score.active) return 'Current PB'
  switch (score.supersedesReason) {
    case 'Score improved': return 'Previous PB'
    case 'Worse score': return 'Worse attempt'
    case 'Partial attempt': return 'Quit early'
    case 'Complexity reweight': return 'Reweighted'
    case 'XP curve update': return 'XP recomputed'
    case 'User merge': return 'Merged account'
    default: return score.partial ? 'Quit early' : 'Historical'
  }
}

export function attemptLabel({ score, play }: Attempt): string {
  if (!score?.active && play?.endType && play.endType !== 'completed') {
    const time = formatChartDuration(play.finishedTime)
    return time ? `${END_LABELS[play.endType]} at ${time}` : END_LABELS[play.endType]
  }
  return score ? scoreLabel(score) : 'Finished'
}

export function xpSplit(scores: ScoreResponse[]): string {
  const sum = (key: 'baseXp' | 'bonusXp') => scores.reduce((total, score) => total + (score[key] ?? 0), 0)
  return `Base ${formatFixed(sum('baseXp'), 1)}, bonus ${formatFixed(sum('bonusXp'), 1)}`
}

export function attemptAccuracy({ score, play }: Attempt): number | null {
  return score?.accuracy ?? play?.accuracy ?? null
}

export function attemptMistakes({ score, play }: Attempt): string {
  const counts = score ?? play
  return MISTAKES.flatMap(({ key, one, many }) => {
    const count = counts?.[key]
    return count ? `${formatCount(count)} ${count === 1 ? one : many}` : []
  }).join(', ')
}

export function attemptEnd({ score, play }: Attempt): PlayEndType {
  return play?.endType ?? (score?.partial ? 'quit' : 'completed')
}

export function finishedAccuracy(attempt: Attempt): number | null {
  return attemptEnd(attempt) === 'completed' ? attemptAccuracy(attempt) : null
}

export function hasFilters({ ends, fullCombo, sort }: AttemptFilters, range: AccuracyRange | null): boolean {
  return ends.length > 0 || fullCombo || sort !== 'newest' || !!range
}

export function filterAttempts(attempts: Attempt[], { ends, fullCombo, sort }: AttemptFilters, range: AccuracyRange | null): Attempt[] {
  const matching = attempts.filter((attempt) => {
    const end = attemptEnd(attempt)
    if (ends.length && !ends.includes(end)) return false
    if (fullCombo && (end !== 'completed' || attemptMistakes(attempt))) return false
    if (!range) return true
    const accuracy = finishedAccuracy(attempt)
    return accuracy != null && accuracy >= range[0] / 100 && accuracy <= range[1] / 100
  })
  if (sort === 'newest') return matching
  return sort === 'best'
    ? matching.sort((a, b) => (finishedAccuracy(b) ?? -1) - (finishedAccuracy(a) ?? -1))
    : matching.sort((a, b) => (finishedAccuracy(a) ?? 2) - (finishedAccuracy(b) ?? 2))
}

function attemptKind(attempt: Attempt): AttemptKind {
  const { score } = attempt
  if (score?.active) return 'pb'
  const end = attemptEnd(attempt)
  return end === 'completed' && score?.supersedesReason === 'Score improved' ? 'previous-pb' : end
}

export function attemptToken(attempt: Attempt): string {
  return `--attempt-${attemptKind(attempt)}`
}
