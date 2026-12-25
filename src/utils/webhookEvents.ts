import type { GrantScope, StaffScope, WebhookTarget, WebhookTargetType } from '@/types/api/applications'
import type { MapDifficultyRef } from '@/types/api/common'
import { formatDifficulty } from './mappers'

export interface WebhookEventRule {
  name: string
  siteWide: boolean
  targets: WebhookTargetType[]
  grant?: GrantScope
  staff?: StaffScope
}

export interface NamedTarget extends WebhookTarget {
  player?: { name: string }
  clan?: { name: string }
  campaign?: { name: string }
  map?: Pick<MapDifficultyRef, 'songName' | 'difficulty'>
}

function rule(name: string, siteWide: boolean, ...targets: WebhookTargetType[]): WebhookEventRule {
  return { name, siteWide, targets }
}

export const WEBHOOK_EVENTS: WebhookEventRule[] = [
  rule('score.submitted', false, 'player', 'clan', 'map'),
  rule('milestone.completed', false, 'player', 'clan'),
  rule('mission.completed', false, 'player', 'clan'),
  rule('campaign.node.completed', false, 'player', 'clan', 'campaign'),
  rule('campaign.completed', false, 'player', 'clan', 'campaign'),
  rule('crate.opened', true, 'player', 'clan'),
  rule('market.listing.bid', true, 'player'),
  rule('market.listing.extended', true, 'player'),
  rule('market.listing.sold', true, 'player'),
  rule('market.listing.closed', true, 'player'),
  rule('clan.war.declared', true, 'clan'),
  rule('clan.war.updated', false, 'clan'),
  rule('clan.war.hit', false, 'clan', 'player'),
  rule('clan.war.break', true, 'clan', 'player'),
  rule('clan.war.ended', true, 'clan'),
  rule('clan.founded', true),
  rule('clan.alliance.formed', true, 'clan'),
  rule('clan.alliance.ended', true, 'clan'),
  rule('clan.rival.declared', true, 'clan'),
  rule('clan.season.closed', true),
  rule('clan.mission.completed', true, 'clan'),
  rule('clan.member.joined', true, 'clan', 'player'),
  rule('clan.member.left', true, 'clan', 'player'),
  rule('clan.leveled.up', true, 'clan'),
  rule('map.status.changed', true, 'map'),
  rule('map.comment.created', true, 'map'),
  rule('map.vote.cast', true, 'map'),
  rule('player.banned', true, 'player'),
  { ...rule('notification.created', false, 'player'), grant: 'notifications.read' },
  { ...rule('clan.chat.message', false, 'clan'), grant: 'clans.chat.read' },
  { ...rule('campaign.chat.message', false, 'campaign'), grant: 'campaigns.chat.read' },
  { ...rule('notification.discord', true), staff: 'notifications.relay' },
  { ...rule('chat.relay.message', true), staff: 'chats.relay' },
]

export function eventAllows(event: WebhookEventRule, types: WebhookTargetType[]): boolean {
  return types.length ? event.targets.some((type) => types.includes(type)) : event.siteWide
}

export function targetLabel(target: NamedTarget): string {
  if (target.player) return target.player.name
  if (target.clan) return target.clan.name
  if (target.campaign) return target.campaign.name
  if (target.map) return `${target.map.songName} ${formatDifficulty(target.map.difficulty)}`
  return `Unavailable ${target.type}`
}
