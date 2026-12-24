import type { CampaignProgressResponse } from '@/types/api/campaigns'
import type { DifficultyListParams, PublicMapDifficultyResponse } from '@/types/api/maps'
import type { PlayDetailResponse, PlayListParams, PlayNote, PlayResponse } from '@/types/api/plays'
import type {
  ApCurveResponse,
  HistoricScoresParams,
  HistoricStatisticsParams,
  LevelResponse,
  NameHistoryEntry,
  PinnedScoreResponse,
  ProfileUpdateRequest,
  RankingHistoryResponse,
  ScoreResponse,
  SkillResponse,
  StatsDiffResponse,
  SyncSettings,
  UserAllStatisticsResponse,
  UserCategoryStatisticsResponse,
  UserMilestoneProgressResponse,
  UserResponse,
  UserScoresParams,
} from '@/types/api/users'
import type { Page } from '@/types/pagination'
import { ApiError, get, getFile, getLoggedOut, patch, put, type DownloadedFile } from './client'
import { buildQuery } from './utils'

export function getUser(userId: string): Promise<UserResponse> {
  return get<UserResponse>(`/users/${userId}`)
}

export function getUserScores(
  userId: string,
  params?: UserScoresParams,
): Promise<Page<ScoreResponse>> {
  return get<Page<ScoreResponse>>(`/users/${userId}/scores${buildQuery(params)}`)
}

export function getUserApCurves(userId: string): Promise<ApCurveResponse[]> {
  return get<ApCurveResponse[]>(`/users/${userId}/ap-curves`)
}

export function getUserLevel(userId: string): Promise<LevelResponse> {
  return get<LevelResponse>(`/users/${userId}/level`)
}

export function getUserCampaignProgress(
  userId: string,
  campaignId: string,
): Promise<CampaignProgressResponse> {
  return get<CampaignProgressResponse>(`/users/${userId}/campaigns/${campaignId}`)
}

export function getUserOverallStatistics(
  userId: string,
): Promise<UserCategoryStatisticsResponse> {
  return get<UserCategoryStatisticsResponse>(`/users/${userId}/statistics`)
}

export function getUserAllStatistics(
  userId: string,
): Promise<UserAllStatisticsResponse> {
  return get<UserAllStatisticsResponse>(`/users/${userId}/statistics/all`)
}

export function getUserHistoricStatistics(
  userId: string,
  params: HistoricStatisticsParams,
): Promise<UserCategoryStatisticsResponse[]> {
  return get<UserCategoryStatisticsResponse[]>(
    `/users/${userId}/statistics/historic${buildQuery(params)}`,
  )
}

export function getUserRankingHistory(
  userId: string,
  params: HistoricStatisticsParams,
): Promise<RankingHistoryResponse[]> {
  return get<RankingHistoryResponse[]>(
    `/users/${userId}/ranking-history${buildQuery(params)}`,
  )
}

export function getUserStatsDiff(
  userId: string,
  category?: string,
): Promise<StatsDiffResponse | null> {
  return get<StatsDiffResponse | undefined>(
    `/users/${userId}/stats-diff${buildQuery({ category })}`,
  )
    .then((res) => res ?? null)
    .catch(() => null)
}

export function getUserPinnedMilestones(
  userId: string,
): Promise<UserMilestoneProgressResponse[]> {
  return get<UserMilestoneProgressResponse[]>(`/users/${userId}/pinned-milestones`)
}

export function getUserMissingMaps(
  userId: string,
  params?: DifficultyListParams,
): Promise<Page<PublicMapDifficultyResponse>> {
  return get<Page<PublicMapDifficultyResponse>>(`/users/${userId}/missing-maps${buildQuery(params)}`)
}

export function getUserScoresHistoric(
  userId: string,
  params: HistoricScoresParams,
): Promise<ScoreResponse[]> {
  return get<ScoreResponse[]>(`/users/${userId}/scores/historic${buildQuery(params)}`)
}

export function getUserPlays(userId: string, params?: PlayListParams): Promise<Page<PlayResponse>> {
  return get<Page<PlayResponse>>(`/users/${userId}/plays${buildQuery(params)}`)
}

export function getUserPlay(userId: string, endedAt: string): Promise<PlayDetailResponse> {
  return get<PlayDetailResponse>(`/users/${userId}/plays/${endedAt}`)
}

export async function isPlayPublic(userId: string, endedAt: string): Promise<boolean> {
  try {
    const { play } = await getLoggedOut<PlayDetailResponse>(`/users/${userId}/plays/${endedAt}`)
    return play.endedAt === endedAt
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return false
    throw err
  }
}

export function getUserPlayNotes(userId: string, endedAt: string): Promise<PlayNote[]> {
  return get<PlayNote[]>(`/users/${userId}/plays/${endedAt}/notes`)
}

export function downloadPlayReplay(userId: string, endedAt: string): Promise<DownloadedFile> {
  return getFile(`/users/${userId}/plays/${endedAt}/replay`)
}

export function getUserPinnedScores(userId: string): Promise<PinnedScoreResponse[]> {
  return get<PinnedScoreResponse[]>(`/users/${userId}/pinned-scores`)
}

export function getUserSkill(userId: string): Promise<SkillResponse> {
  return get<SkillResponse>(`/users/${userId}/skill`)
}

export function updateMyProfile(body: ProfileUpdateRequest): Promise<void> {
  return patch<void>('/users/me/profile', body)
}

export function getUserNameHistory(userId: string): Promise<NameHistoryEntry[]> {
  return get<NameHistoryEntry[]>(`/users/${userId}/name-history`)
}

export function getMySyncSettings(): Promise<SyncSettings> {
  return get<SyncSettings>('/users/me/settings/sync')
}

export function putMySyncSettings(body: SyncSettings): Promise<void> {
  return put<void>('/users/me/settings/sync', body)
}
