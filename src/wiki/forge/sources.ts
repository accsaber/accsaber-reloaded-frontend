import { ApiError } from '@/api/client'
import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { PlayDetailResponse, PlayNote, PlayResponse } from '@/types/api/plays'
import type { ScoreResponse } from '@/types/api/users'
import { daysSince } from '@/utils/formatters'
import type { LeaderboardEntry } from '@/wiki/missionSim'

export type OwnScore = ScoreResponse & { map: PublicMapDifficultyResponse }

const PAGE = { page: 0, size: 600 }
export const WEEK_DAYS = 7
const CHECKED_MAPS = 12

const playedAt = (map: PublicMapDifficultyResponse) => map.statistics?.createdAt ?? ''

export function lastPlayed(maps: PublicMapDifficultyResponse[]): PublicMapDifficultyResponse[] {
  return [...maps].sort((a, b) => playedAt(b).localeCompare(playedAt(a))).slice(0, CHECKED_MAPS)
}

export function longestUnplayed(maps: PublicMapDifficultyResponse[]): { map: PublicMapDifficultyResponse; since: string }[] {
  return maps
    .map((map) => ({ map, since: [map.rankedAt ?? '', playedAt(map)].sort()[1] }))
    .sort((a, b) => a.since.localeCompare(b.since))
}

export function createSources() {
  const cache = new Map<string, Promise<unknown>>()

  function once<T>(key: string, load: () => Promise<T>): Promise<T> {
    const known = cache.get(key) as Promise<T> | undefined
    if (known) return known
    const pending = load().catch((err: unknown) => {
      cache.delete(key)
      throw err
    })
    cache.set(key, pending)
    return pending
  }

  const pool = (categoryId: string): Promise<PublicMapDifficultyResponse[]> =>
    once(`pool:${categoryId}`, async () => {
      const { getDifficulties } = await import('@/api/maps')
      return (await getDifficulties({ ...PAGE, categoryId, status: 'RANKED' })).content
    })

  const leaderboard = (mapId: string): Promise<LeaderboardEntry[]> =>
    once(`leaderboard:${mapId}`, async () => {
      const { getDifficultyScores } = await import('@/api/maps')
      const { content } = await getDifficultyScores(mapId, { ...PAGE, sort: 'ap,desc' })
      return content.map((score) => ({
        ap: score.ap,
        skillLevel: score.skillLevel ?? null,
        name: score.userName,
        userId: score.userId,
        accuracy: score.accuracy,
        streak115: score.streak115,
      }))
    })

  const scoresThisWeek = (mapId: string): Promise<ScoreResponse[]> =>
    once(`week:${mapId}`, async () => {
      const { getDifficultyScores } = await import('@/api/maps')
      const { content } = await getDifficultyScores(mapId, { page: 0, size: 100, sort: 'timeSet,desc' })
      return content.filter((score) => daysSince(score.timeSet) < WEEK_DAYS)
    })

  const latestScores = (userId: string): Promise<ScoreResponse[]> =>
    once(`latest:${userId}`, async () => {
      const { getUserScores } = await import('@/api/users')
      return (await getUserScores(userId, { ...PAGE, sort: 'timeSet,desc' })).content
    })

  const scores = (userId: string, categoryId: string): Promise<OwnScore[]> =>
    once(`scores:${userId}:${categoryId}`, async () => {
      const { getUserScores } = await import('@/api/users')
      const [page, maps] = await Promise.all([
        getUserScores(userId, { ...PAGE, categoryId, sort: 'ap,desc' }),
        pool(categoryId),
      ])
      const byId = new Map(maps.map((map) => [map.id, map]))
      return page.content.flatMap((score) => {
        const map = byId.get(score.mapDifficultyId)
        return map ? [{ ...score, map }] : []
      })
    })

  const scoreHistory = (userId: string, mapDifficultyId: string): Promise<ScoreResponse[]> =>
    once(`history:${userId}:${mapDifficultyId}`, async () => {
      const { getUserScoresHistoric } = await import('@/api/users')
      return getUserScoresHistoric(userId, { mapDifficultyId, amount: 120, unit: 'mo' })
    })

  const plays = (userId: string): Promise<PlayResponse[]> =>
    once(`plays:${userId}`, async () => {
      const { getUserPlays } = await import('@/api/users')
      return (await getUserPlays(userId, PAGE)).content
    })

  const play = (userId: string, endedAt: string): Promise<PlayDetailResponse> =>
    once(`play:${userId}:${endedAt}`, async () => (await import('@/api/users')).getUserPlay(userId, endedAt))

  const notes = (userId: string, endedAt: string): Promise<PlayNote[]> =>
    once(`notes:${userId}:${endedAt}`, async () => (await import('@/api/users')).getUserPlayNotes(userId, endedAt))

  const mapOfTheDay = async (): Promise<PublicMapDifficultyResponse | null> => {
    const { getMapOfTheDay } = await import('@/api/missions')
    try {
      return (await getMapOfTheDay()).map
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null
      throw err
    }
  }

  return { pool, mapOfTheDay, leaderboard, scoresThisWeek, latestScores, scores, scoreHistory, plays, play, notes }
}

export type ForgeSources = ReturnType<typeof createSources>
