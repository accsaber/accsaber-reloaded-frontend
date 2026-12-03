import type { GrantScope, StaffScope, WebhookTargetType } from '@/types/api/applications'

export interface WebhookEventRule {
  name: string
  siteWide: boolean
  targets: WebhookTargetType[]
  grant?: GrantScope
  staff?: StaffScope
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

export function eventAllows(event: WebhookEventRule, target: WebhookTargetType | null): boolean {
  return target ? event.targets.includes(target) : event.siteWide
}
