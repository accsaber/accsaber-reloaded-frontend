import type { BatchStatus, Difficulty, MapVoteAction, StaffRole, StaffUserStatus, VoteType } from '../enums'
import type { MilestoneRewardResponse } from './milestones'

export interface CreateStaffUserRequest {
  username?: string
  email?: string
  password: string
  role: StaffRole
  userId?: string
}

export interface UpdateStaffRoleRequest {
  role: StaffRole
}

export interface UpdateStaffStatusRequest {
  status: StaffUserStatus
}

export interface LinkUserRequest {
  userId: string
}

export interface ForceChangePasswordRequest {
  newPassword: string
}

export interface StaffUserResponse {
  id: string
  username: string
  email: string | null
  role: StaffRole
  status: StaffUserStatus
  active: boolean
  userId: string | null
  oauthLinks: StaffOAuthLinkResponse[]
  createdAt: string
}

export interface StaffOAuthLinkResponse {
  id: string
  provider: string
  providerId: string
  createdAt: string
}

export interface ImportMapFromLeaderboardIdsRequest {
  ssLeaderboardId?: string
  blLeaderboardId: string
  categoryId: string
  difficulty: Difficulty
  characteristic: string
  batchId?: string | null
}

export interface UpdateMapComplexityRequest {
  complexity: number
}

export interface CreateBatchRequest {
  name: string
  description?: string
}

export interface UpdateBatchRequest {
  name: string
  description: string | null
}

export interface UpdateBatchStatusRequest {
  status: BatchStatus
}

export interface CastVoteRequest {
  vote: VoteType
  type: MapVoteAction
  suggestedComplexity?: number
  criteriaVote?: VoteType
  criteriaVoteOverride?: boolean
  reason?: string
}

export interface DuplicateCandidateResponse {
  primary: PlayerRef
  secondary: PlayerRef
  identicalScores: number
  primaryTotalScores: number
  secondaryTotalScores: number
}

export interface DuplicateLinkResponse {
  id: string
  primary: PlayerRef
  secondary: PlayerRef
  merged: boolean
  mergedAt: string | null
  reason: string | null
  createdAt: string
}

export interface CreateDuplicateLinkRequest {
  primaryUserId: string
  secondaryUserId: string
  reason?: string
}

export interface MergeDuplicateRequest {
  primaryUserId: string
  secondaryUserId: string
  reason?: string
}
export type MilestoneProgressModel = 'LINEAR' | 'CURVE' | 'LOG'

export interface MilestoneRewardRequest {
  itemId: string
  quantity: number
}

export interface RedeemCodeRequest {
  code: string
  rewards: MilestoneRewardRequest[]
  startsAt?: string
  endsAt?: string
}

export interface RedeemCodeResponse {
  id: string
  code: string
  active: boolean
  rewards: MilestoneRewardResponse[]
  redemptions: number
  startsAt?: string
  endsAt?: string
  createdAt: string
}

export interface RedemptionResponse {
  player: PlayerRef
  redeemedAt: string
}

export interface CreateMilestoneRequest {
  setId: string
  categoryId?: string
  title: string
  description: string
  type: string
  tier: string
  iconGroup?: string
  xp: number
  querySpec: Record<string, unknown>
  targetValue: number
  comparison: string
  mapDifficultyIds?: string[]
  awardsItemId?: string
  rewards?: MilestoneRewardRequest[]
  positionX?: number
  positionY?: number
  progressModel?: MilestoneProgressModel
  progressCurveId?: string | null
  progressFloor?: number | null
}

export interface LinkMilestoneMapRequest {
  mapDifficultyIds: string[]
}

export interface UpdateMilestoneRequest {
  title?: string
  description?: string
  awardsItemId?: string
  querySpec?: Record<string, unknown>
  xp?: number
  tier?: string
  iconGroup?: string
  targetValue?: number
  comparison?: string
  rewards?: MilestoneRewardRequest[]
  positionX?: number
  positionY?: number
  progressModel?: MilestoneProgressModel
  progressCurveId?: string | null
  progressFloor?: number | null
}

export interface CreateMilestoneSetRequest {
  title: string
  description: string
  setBonusXp: number
  awardsItemId?: string
}

export interface CreatePrerequisiteRequest {
  milestoneId: string
  prerequisiteMilestoneId: string
  blocker: boolean
}

export interface UpdatePrerequisiteRequest {
  blocker: boolean
}

export type { ActivateMilestonesRequest, AdminMilestoneListParams } from './milestones'

import type {
  BarrierConditionType,
  CampaignBoundClear,
  CampaignCompletionMode,
  CampaignModifierRequirement,
  CampaignNodeBorderLayer,
  CampaignRequirementType,
  CampaignPrerequisiteMode,
  CampaignTargetMode,
  CheckpointLabelPosition,
} from '../enums'
import type { CampaignBackgroundPlacement } from './campaigns'
import type { PlayerRef } from './common'

export type CampaignBackgroundPlacementInput =
  | CampaignBackgroundPlacement
  | Record<string, never>

export interface CreateCampaignRequest {
  creatorId?: number
  creatorAlias?: string
  name: string
  slug?: string
  summary?: string
  description?: string
  progressionAgnostic?: boolean
  completionMode?: CampaignCompletionMode
  playlistExportEnabled?: boolean
  backgroundUrl?: string
  backgroundColor?: string
  background?: CampaignBackgroundPlacementInput
  tagIds?: string[]
}

export interface UpdateCampaignRequest {
  name?: string
  slug?: string
  summary?: string
  description?: string
  progressionAgnostic?: boolean
  completionMode?: CampaignCompletionMode
  playlistExportEnabled?: boolean
  completionXp?: number
  creatorAlias?: string
  backgroundUrl?: string | null
  backgroundColor?: string | null
  background?: CampaignBackgroundPlacementInput
  tagIds?: string[]
}

export interface CampaignPrerequisiteInput {
  comesFromCampaignDifficultyId: string
  color?: string
}

export interface CampaignModifierInput {
  modifierId: string
  requirement: CampaignModifierRequirement
}

export interface CampaignTargetInput {
  requirementType: CampaignRequirementType
  requirementValue?: number | null
  requirementValueMax?: number | null
}

export interface AddCampaignDifficultyRequest {
  mapDifficultyId: string
  requirementType: CampaignRequirementType
  requirementValue?: number
  requirementValueMax?: number
  targetMode?: CampaignTargetMode
  targets?: CampaignTargetInput[]
  modifiers?: CampaignModifierInput[]
  description?: string
  checkpointLabel?: string
  checkpointLabelPosition?: CheckpointLabelPosition
  checkpointAvatarUrl?: string
  nodeBorderUrl?: string
  nodeBorderLayer?: CampaignNodeBorderLayer
  checkpointColor?: string
  checkpointSize?: number
  borderColor?: string
  borderShape?: string
  size?: number
  positionX: number
  positionY: number
  xp?: number
  terminal?: boolean
  prerequisites?: CampaignPrerequisiteInput[]
  prerequisiteMode?: CampaignPrerequisiteMode
}

export interface UpdateCampaignDifficultyRequest {
  requirementType?: CampaignRequirementType
  targetMode?: CampaignTargetMode
  targets?: CampaignTargetInput[]
  modifiers?: CampaignModifierInput[]
  description?: string | null
  checkpointLabel?: string | null
  checkpointLabelPosition?: CheckpointLabelPosition | null
  checkpointAvatarUrl?: string | null
  nodeBorderUrl?: string | null
  nodeBorderLayer?: CampaignNodeBorderLayer
  checkpointColor?: string | null
  checkpointSize?: number | null
  positionX?: number
  positionY?: number
  xp?: number
  terminal?: boolean
  prerequisites?: CampaignPrerequisiteInput[]
  prerequisiteMode?: CampaignPrerequisiteMode
}

export interface AddCampaignItemRequest {
  itemId: string
  quantity?: number
}

export interface AddCampaignBarrierRequest {
  conditionType: BarrierConditionType
  conditionValue?: number | null
  conditionValueMax?: number | null
  description?: string
  checkpointLabel?: string
  checkpointLabelPosition?: CheckpointLabelPosition
  checkpointAvatarUrl?: string
  checkpointColor?: string
  borderColor?: string
  borderShape?: string
  size?: number
  checkpointSize?: number
  positionX: number
  positionY: number
  xp?: number
  prerequisites?: CampaignPrerequisiteInput[]
  affectedCampaignDifficultyIds?: string[]
}

export interface UpdateCampaignBarrierRequest {
  conditionType?: BarrierConditionType
  conditionValue?: number | null
  conditionValueMax?: number | null
  clear?: CampaignBoundClear[]
  description?: string | null
  checkpointLabel?: string | null
  checkpointLabelPosition?: CheckpointLabelPosition | null
  checkpointAvatarUrl?: string | null
  checkpointColor?: string | null
  checkpointSize?: number | null
  positionX?: number
  positionY?: number
  xp?: number
  prerequisites?: CampaignPrerequisiteInput[]
  prerequisiteMode?: CampaignPrerequisiteMode
  affectedCampaignDifficultyIds?: string[]
}

export interface CampaignTextRequest {
  content?: string
  positionX: number
  positionY: number
  font?: string
  scale?: number
  color?: string
  effects?: string
}

export interface CampaignElementStyle {
  borderColor?: string
  borderShape?: string
  size?: number
  connectionColor?: string
}

export interface StyleCampaignElementsRequest {
  ids?: string[]
  connections?: { fromId: string; toId: string }[]
  style: CampaignElementStyle
}

export interface CampaignElementMove {
  id: string
  positionX: number
  positionY: number
}

export interface RemoveScoreParams {
  userId: string
  mapDifficultyId: string
  reason?: string
}

export interface WsStatus {
  [platform: string]: Record<string, unknown>
}

export interface CountryOverrideRequest {
  country: string | null
}
