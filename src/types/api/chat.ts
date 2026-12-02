import type { ApplicationRef } from './applications'
import type { ClanWarRefResponse, PublicClanResponse } from './clans'
import type { PlayerRef } from './common'

export type ChatEvent =
  | 'member_joined'
  | 'member_left'
  | 'member_kicked'
  | 'alliance_formed'
  | 'alliance_ended'
  | 'rival_declared'
  | 'rivaled_by'
  | 'war_declared'
  | 'war_received'
  | 'war_preparing'
  | 'war_started'
  | 'war_hit'
  | 'war_break'
  | 'war_ended'
  | 'missions_refreshed'
  | 'war_ally_joined'
  | 'war_ally_left'

export interface ChatAttachment {
  url: string
  name?: string | null
  width?: number | null
  height?: number | null
}

export interface ChatMessageResponse {
  id: string
  author: PlayerRef | null
  application?: ApplicationRef
  senderName?: string
  senderAvatarUrl?: string
  attachments?: ChatAttachment[]
  content: string | null
  event: ChatEvent | null
  subject: PlayerRef | null
  clan: PublicClanResponse | null
  war: ClanWarRefResponse | null
  rankingTeam?: boolean
  createdAt: string
}

export interface ChatUnreadResponse {
  count: number
  latestAt: string | null
}

export interface SendChatMessageRequest {
  content: string
}
