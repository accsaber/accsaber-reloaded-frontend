import type {
  MapOfTheDayResponse,
  MissionContributorResponse,
  CommunityMissionListParams,
  MissionListParams,
  MissionResponse,
} from '@/types/api/missions'
import type { Page, PaginationParams } from '@/types/pagination'
import { get, post } from './client'
import { buildQuery } from './utils'

export function getMyMissions(params?: MissionListParams): Promise<MissionResponse[]> {
  return get<MissionResponse[]>(`/users/me/missions${buildQuery(params)}`)
}

export function getMyCompletedMissions(): Promise<MissionResponse[]> {
  return get<MissionResponse[]>(`/users/me/missions${buildQuery({ completed: true })}`)
}

export function getRerollsLeft(): Promise<number> {
  return get<number>('/users/me/missions/rerolls')
}

export function rerollMission(missionId: string): Promise<MissionResponse> {
  return post<MissionResponse>(`/users/me/missions/${missionId}/reroll`)
}

export function getMapOfTheDay(): Promise<MapOfTheDayResponse> {
  return get<MapOfTheDayResponse>('/missions/map-of-the-day')
}

export function getCommunityMissions(
  params?: CommunityMissionListParams,
): Promise<MissionResponse[]> {
  return get<MissionResponse[]>(`/missions/community${buildQuery(params)}`)
}

export function getCommunityContributors(
  missionId: string,
  params?: PaginationParams,
): Promise<Page<MissionContributorResponse>> {
  return get<Page<MissionContributorResponse>>(
    `/missions/community/${missionId}/contributors${buildQuery(params)}`,
  )
}
