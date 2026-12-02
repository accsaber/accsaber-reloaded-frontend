import type { GrantScope, StaffScope } from '@/types/api/applications'

export const GRANT_SCOPE_LABELS: Record<GrantScope, string> = {
  identify: 'See who you are',
  'profile.write': 'Change your profile',
  'settings.read': 'Read your settings',
  'missions.read': 'Read your missions',
  'notifications.read': 'Read your notifications',
  'notifications.write': 'Mark and clear your notifications',
  'relations.write': 'Follow, rival and block for you',
  'maps.comment': 'Comment on maps as you',
  'clans.chat.read': 'Read your clan chat',
  'clans.chat.write': 'Post in your clan chat',
  'campaigns.chat.read': 'Read your campaign chats',
  'campaigns.chat.write': 'Post in your campaign chats',
}

export const STAFF_SCOPE_LABELS: Record<StaffScope, string> = {
  'supporters.manage': 'Manage supporters',
  'maps.comments.bridge': 'Bridge map comments',
  'notifications.relay': 'Relay notifications',
  'chats.relay': 'Relay chats',
  'webhooks.manage': 'Manage its webhooks',
}

export const EDITABLE_STAFF_SCOPES: StaffScope[] = [
  'chats.relay',
  'maps.comments.bridge',
  'notifications.relay',
  'supporters.manage',
]

export function isGrantScope(scope: string): scope is GrantScope {
  return Object.keys(GRANT_SCOPE_LABELS).includes(scope)
}

export function isWriteScope(scope: GrantScope): boolean {
  return scope.endsWith('.write') || scope === 'maps.comment'
}

export function scopeLabels(scopes: GrantScope[]): string {
  return scopes.map((scope) => GRANT_SCOPE_LABELS[scope] ?? scope).join(', ')
}
