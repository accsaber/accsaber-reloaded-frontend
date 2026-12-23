export type Visibility = 'public' | 'followers_only' | 'private'

export type SettingGroup = 'privacy' | 'appearance' | 'notifications' | 'clans'

export type ReplayService = 'beatleader' | 'beatleader_replayer' | 'chroviewer' | 'arcviewer'

export type ComplexityNumberStyle = 'colored' | 'plain'

export type ScoreRowField =
  | 'difficulty'
  | 'accuracy'
  | 'ap'
  | 'weighted_ap'
  | 'complexity'
  | 'category'
  | 'streak_115'
  | 'max_streak_115'
  | 'pauses'
  | 'play_count'
  | 'last_played_at'
  | 'date'

export type SettingsBag = Record<string, unknown>

export interface PrivacySettings extends SettingsBag {
  'privacy.followingVisibility': Visibility
  'privacy.rivalsVisibility': Visibility
  'privacy.playsVisibility': Visibility
  'privacy.showOnlineStatus': boolean
}

export interface AppearanceSettings extends SettingsBag {
  'appearance.theme': string
  'appearance.colorScheme': string
  'appearance.primaryReplayService': ReplayService
  'appearance.fallbackReplayService': ReplayService | null
  'appearance.complexityNumberStyle': ComplexityNumberStyle
  'appearance.complexityBar': boolean
  'appearance.scoreRowFields': ScoreRowField[]
  'appearance.hideReloadedProfileFeatures': boolean
  'appearance.showStatisticsChart': boolean
  'appearance.clanChatBubble': boolean
  'appearance.animateItemsOnMobile': boolean
}

export interface ClanSettings extends SettingsBag {
  'clans.warParticipation': boolean
}

export interface NotificationSettings extends SettingsBag {
  'notifications.tradeOffer': boolean
  'notifications.tradeResolved': boolean
  'notifications.marketSold': boolean
  'notifications.marketBid': boolean
  'notifications.marketOutbid': boolean
  'notifications.marketWon': boolean
  'notifications.itemEarned': boolean
  'notifications.server': boolean
  'notifications.clanMembership': boolean
  'notifications.clanAlliance': boolean
  'notifications.clanWar': boolean
  'notifications.campaignInvite': boolean
  'notifications.mapFollowed': boolean
  'notifications.discord': string[]
}
