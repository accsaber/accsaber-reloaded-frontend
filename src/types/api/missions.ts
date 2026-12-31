import type { PlayerRef } from './common'
import type { CategoryCode } from '@/types/display'
import type { ItemResponse } from './items'
import type { PublicMapDifficultyResponse } from './maps'

export type MissionType =
  | 'PLAY_N_MAPS'
  | 'XP_IN_WINDOW'
  | 'ACC_ON_MAP'
  | 'AP_ON_MAP'
  | 'PB_SPECIFIC_MAP'
  | 'PB_ABOVE_THRESHOLD'
  | 'SNIPE_PLAYER_ON_MAP'
  | 'STREAK_ON_MAP'
  | 'STREAK_N_IN_CATEGORY'
  | 'STREAK_SUM_N'
  | 'COMEBACK_PB'
  | 'SCORES_N'
  | 'SNIPE_RIVAL_ANY_MAP'
  | 'AP_GAIN_OVERALL'
  | 'BATCH_PLAY_N'
  | 'PB_RANKED_BEFORE_N'
  | 'CAMPAIGN_COMPLETE_N'
  | 'STALE_PB_N'
  | 'NEAR_PB_ON_MAP'
  | 'NO_PAUSE_N'
  | 'SNIPE_PLAYER_N_MAPS'
  | 'NEW_TOP_PLAY_N'
  | 'PB_ACC_GAIN'
  | 'CUTS_115_N'
  | 'NO_RESTART_STREAK_N'
  | 'PLAYTIME_IN_WINDOW'
  | 'MIN_CUT_ON_MAP'
  | 'ACC_FLOOR_ON_MAP'
  | 'HALF_PB_ON_MAP'
  | 'TRAILING_PB_ON_MAP'
  | 'NOTE_GROUP_ACC_ON_MAP'
  | 'PLAY_SPECIFIC_MAP'
  | 'MISSIONS_COMPLETE_N'
  | 'DISTINCT_MAPS_N'
  | 'SNIPE_CLANMATE_ANY_MAP'
  | 'MEMBERS_PLAY_MAP_N'

export type MissionPool = 'daily' | 'weekly' | 'event' | 'community' | 'clan'

export type MissionStatus = 'active' | 'completed' | 'expired' | 'rerolled' | 'voided'

export type MissionBand = 'easy' | 'medium' | 'hard' | 'extreme'

export interface MissionNoteTarget {
  from: number
  to: number
  pattern?: string
  cut?: number
  average?: number
  pbAverage?: number
  startsAt?: number
  endsAt?: number
}

export interface MissionResponse {
  id: string
  name: string
  description: string
  type: MissionType
  pool: MissionPool
  parentMissionId?: string | null
  perMember?: boolean

  categoryId?: string
  categoryCode?: CategoryCode

  targetMap?: PublicMapDifficultyResponse
  targetPlayer?: PlayerRef

  targetAcc?: number
  targetAp?: number
  targetScore?: number
  targetCount?: number
  targetXp?: number
  targetThresholdAp?: number
  targetStreak?: number
  noteTarget?: MissionNoteTarget

  xpReward?: number
  clanXpReward?: number
  standingReward?: number
  itemReward?: ItemResponse

  status?: MissionStatus
  band?: MissionBand
  progressCount?: number
  progressValue?: number
  targetValue?: number
  assignedAt?: string
  expiresAt?: string
  completedAt?: string

  code?: string
  week?: number
  unlocksAt?: string
  completableUntil?: string
  unlocked?: boolean
  open?: boolean
  repeatable?: boolean
  maxCompletions?: number

  contributors?: number
  yourContribution?: number
  endsWithWeek?: boolean
}

export interface MapOfTheDayResponse {
  day: string
  map: PublicMapDifficultyResponse
  players: number
  xp: number
  maxXp: number
  baseXp: number
  xpPerPlayer: number
  endsAt: string
  finished?: boolean
}

export interface MissionListParams {
  pool?: MissionPool
}

export interface CommunityMissionListParams {
  eventId?: string
  active?: boolean
}

export interface MissionContributorResponse {
  rank: number
  player: PlayerRef
  contribution: number
  firstAt: string
  lastAt: string
  rewardedAt?: string
}
