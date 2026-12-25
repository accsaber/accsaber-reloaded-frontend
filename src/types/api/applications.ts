import type { CampaignResponse } from './campaigns'
import type { PublicClanResponse } from './clans'
import type { MapDifficultyRef, PlayerRef } from './common'
import type { PaginationParams } from '../pagination'

export type GrantScope =
  | 'identify'
  | 'profile.write'
  | 'settings.read'
  | 'missions.read'
  | 'notifications.read'
  | 'notifications.write'
  | 'relations.write'
  | 'maps.comment'
  | 'clans.chat.read'
  | 'clans.chat.write'
  | 'campaigns.chat.read'
  | 'campaigns.chat.write'

export type StaffScope =
  | 'supporters.manage'
  | 'maps.comments.bridge'
  | 'notifications.relay'
  | 'chats.relay'
  | 'webhooks.manage'

export interface ApplicationRef {
  id: string
  name: string
  iconUrl?: string
}

export interface ApplicationResponse {
  id: string
  name: string
  description?: string
  iconUrl?: string
  owner: PlayerRef
  confidential: boolean
  redirectUris: string[]
  scopes: StaffScope[]
  active: boolean
  suspendedAt?: string
  suspensionReason?: string
  createdAt: string
}

export interface AdminApplicationResponse {
  application: ApplicationResponse
  authorizedPlayers: number
  webhooks: number
}

export interface AdminApplicationParams extends PaginationParams {
  search?: string
  active?: boolean
}

export interface ApplicationRequest {
  name?: string
  description?: string
  redirectUris?: string[]
  confidential?: boolean
}

export interface ApplicationCredentialsResponse {
  application: ApplicationResponse
  secret: string | null
}

export interface AuthorizationRequest {
  applicationId: string
  redirectUri: string
  scopes: GrantScope[]
  codeChallenge: string
}

export interface AuthorizedApplicationResponse {
  application: ApplicationResponse
  scopes: GrantScope[]
  authorizedAt: string
}

export interface AuthorizedPlayerResponse {
  player: PlayerRef
  scopes: GrantScope[]
  authorizedAt: string
}

export type WebhookFormat = 'json' | 'discord'

export type WebhookTargetType = 'player' | 'clan' | 'campaign' | 'map'

export interface WebhookTarget {
  type: WebhookTargetType
  id: string
}

export interface WebhookTargetResponse extends WebhookTarget {
  player?: PlayerRef
  clan?: PublicClanResponse
  campaign?: CampaignResponse
  map?: MapDifficultyRef
}

export type WebhookDeliveryState = 'delivered' | 'failed' | 'pending'

export interface WebhookResponse {
  id: string
  url: string
  format: WebhookFormat
  events: string[]
  targets: WebhookTargetResponse[]
  grantedBy?: PlayerRef | null
  active: boolean
  failureStreak: number
  recentDeliveries: WebhookDeliveryState[]
  createdAt: string
}

export interface WebhookRequest {
  url: string
  format: WebhookFormat
  events: string[]
  targets: WebhookTarget[]
  userId?: string
}

export interface WebhookDeliveryResponse {
  id: string
  event: string
  attempts: number
  lastStatus?: number | null
  deliveredAt?: string | null
  nextAttemptAt?: string | null
  createdAt: string
}

export interface WebhookKeyResponse {
  algorithm: string
  publicKey: string
}

export interface ChatRelayResponse {
  id: string
  application: ApplicationRef
  enabledBy: PlayerRef
  clan?: PublicClanResponse | null
  campaign?: CampaignResponse | null
  externalId: string
  label: string
  createdAt: string
}
