import { attemptCode } from '@/utils/attempts'
import type { LocationQuery, RouteLocationRaw } from 'vue-router'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_RE.test(value)
}

export function difficultyToSlug(difficulty: string): string {
  return difficulty.toLowerCase().replace(/_/g, '-')
}

export function slugToDifficulty(slug: string): string {
  return slug.toUpperCase().replace(/-/g, '_')
}

export interface MapRouteInput {
  beatsaverCode?: string | null
  mapId: string
  difficulty?: string | null
  difficultyId?: string | null
  characteristic?: string | null
}

function difficultyQuery(input: { difficulty?: string | null; characteristic?: string | null }): Record<string, string> {
  const query: Record<string, string> = {}
  if (input.difficulty) query.difficulty = difficultyToSlug(input.difficulty)
  if (input.characteristic && input.characteristic.toLowerCase() !== 'standard') {
    query.characteristic = input.characteristic
  }
  return query
}

export function buildMapRoute(input: MapRouteInput): RouteLocationRaw {
  if (input.beatsaverCode) return { path: `/maps/${input.beatsaverCode}`, query: difficultyQuery(input) }
  return { path: `/maps/${input.mapId}`, query: input.difficultyId ? { difficultyId: input.difficultyId } : {} }
}

export interface ScoreRouteInput extends Omit<MapRouteInput, 'difficultyId'> {
  userId: string
  mapDifficultyId: string
  active?: boolean
  timeSet?: string
}

export function buildScoreRoute(score: ScoreRouteInput): RouteLocationRaw {
  const { path, query } = buildMapRoute({ ...score, difficultyId: score.mapDifficultyId }) as { path: string; query: Record<string, string> }
  return { path: `${path}/scores/${score.userId}`, query: score.active === false && score.timeSet ? { ...query, attempt: attemptCode(score.timeSet) } : query }
}

export function findDifficulty<T extends { id: string; difficulty: string; characteristic: string }>(
  difficulties: T[],
  query: LocationQuery,
): T | undefined {
  if (query.difficultyId) return difficulties.find((d) => d.id === query.difficultyId)
  if (!query.difficulty) return undefined
  const difficulty = slugToDifficulty(query.difficulty as string)
  const characteristic = ((query.characteristic as string | undefined) ?? 'Standard').toLowerCase()
  return difficulties.find((d) => d.difficulty === difficulty && d.characteristic.toLowerCase() === characteristic)
}

export interface HubRouteInput {
  id: string
  beatsaverCode?: string | null
  difficulty: string
  characteristic: string
}

export function buildDifficultyRoute(input: HubRouteInput & { mapId: string }): RouteLocationRaw {
  return buildMapRoute({ ...input, difficultyId: input.id })
}

export function buildHubRoute(input: HubRouteInput, byId = false): RouteLocationRaw {
  if (!input.beatsaverCode || byId) return { path: `/ranked-queue/${input.id}` }
  return { path: `/ranked-queue/${input.beatsaverCode}`, query: difficultyQuery(input) }
}

export function buildRankingMapRoute(input: HubRouteInput, byId = false): RouteLocationRaw {
  if (!input.beatsaverCode || byId) return { name: 'ranking-map-detail', params: { ref: input.id } }
  return { name: 'ranking-map-detail', params: { ref: input.beatsaverCode }, query: difficultyQuery(input) }
}
