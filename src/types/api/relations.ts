import type { PlayerRef } from './common'
import type { PaginationParams } from '../pagination'

export type UserRelationType = 'follower' | 'rival' | 'blocked'
export type RelationDirection = 'outgoing' | 'incoming'
export type ScoreRelationType = Exclude<UserRelationType, 'blocked'>
export type RelationFilterType = ScoreRelationType | 'clan'

export interface UserRelationRequest {
  targetUserId: string
  type: UserRelationType
}

export interface UserRelationResponse {
  id: string
  user: PlayerRef
  target?: PlayerRef | null
  type: UserRelationType
  createdAt: string
  hidden?: boolean
}

export interface UserRelationCounts {
  followingCount?: number
  followerCount: number
  rivalCount?: number
  rivaledByCount: number
  blockedCount?: number
}

export interface MyRelationsParams extends PaginationParams {
  type?: UserRelationType
}

export interface UserRelationsParams extends PaginationParams {
  type?: UserRelationType
  direction?: RelationDirection
}

export interface RelationScoresParams extends PaginationParams {
  type?: RelationFilterType
  categoryId?: string
  search?: string
  includePrincipal?: boolean
}

export interface PlayerScope {
  country?: string
  relation?: RelationFilterType
}
