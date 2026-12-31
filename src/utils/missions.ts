import type { MissionBand, MissionPool, MissionResponse, MissionType } from '@/types/api/missions'
import { DAY_MS } from '@/utils/constants'
import { formatDays } from '@/utils/formatters'
import { formatDifficulty } from '@/utils/mappers'
import { mod } from '@/utils/math'

export const BAND_LABEL: Record<MissionBand, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  extreme: 'Extreme',
}

export const BAND_RANK: Record<MissionBand, number> = {
  extreme: 0,
  hard: 1,
  medium: 2,
  easy: 3,
}

export const POOL_ORDER: MissionPool[] = ['daily', 'weekly', 'event']

export const POOL_LABEL: Record<MissionPool, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  event: 'Event',
  community: 'Community',
  clan: 'Clan',
}

const MISSION_UNIT: Partial<Record<MissionType, string>> = {
  PLAY_N_MAPS: 'maps',
  BATCH_PLAY_N: 'maps',
  XP_IN_WINDOW: 'XP',
  AP_GAIN_OVERALL: 'AP',
  PB_ABOVE_THRESHOLD: 'PBs',
  PB_RANKED_BEFORE_N: 'PBs',
  SCORES_N: 'PBs',
  STREAK_N_IN_CATEGORY: 'plays',
  STREAK_SUM_N: '115s',
  SNIPE_RIVAL_ANY_MAP: 'snipes',
  CAMPAIGN_COMPLETE_N: 'campaigns',
  STALE_PB_N: 'maps',
  NO_PAUSE_N: 'maps',
  SNIPE_PLAYER_N_MAPS: 'maps',
  NEW_TOP_PLAY_N: 'maps',
  CUTS_115_N: '115s',
  NO_RESTART_STREAK_N: 'maps',
  PLAYTIME_IN_WINDOW: 'minutes',
  MISSIONS_COMPLETE_N: 'missions',
  DISTINCT_MAPS_N: 'maps',
  SNIPE_CLANMATE_ANY_MAP: 'snipes',
  MEMBERS_PLAY_MAP_N: 'members',
}

const INVARIANT_UNITS = new Set(['XP', 'AP', '115s'])

function unitFor(type: MissionType, value: number): string {
  const unit = MISSION_UNIT[type]
  if (!unit) return ''
  return value === 1 && !INVARIANT_UNITS.has(unit) ? unit.slice(0, -1) : unit
}

export function formatMissionValue(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export function missionProgressLabel(type: MissionType, progress: number, target: number): string {
  const counts = `${formatMissionValue(progress)} / ${formatMissionValue(target)}`
  const unit = unitFor(type, target)
  return unit ? `${counts} ${unit}` : counts
}

export function missionUnitLabel(type: MissionType, value: number): string {
  const unit = unitFor(type, value)
  const amount = formatMissionValue(value)
  return unit ? `${amount} ${unit}` : amount
}

const WEEK_MS = 7 * DAY_MS
const FIRST_WEEKLY_RESET = Date.UTC(2024, 0, 1, 4)

export function untilWeeklyReset(now: number): number {
  return WEEK_MS - mod(now - FIRST_WEEKLY_RESET, WEEK_MS)
}

export function memberRowsByParent(rows: MissionResponse[]): Map<string, MissionResponse> {
  const map = new Map<string, MissionResponse>()
  for (const row of rows) if (row.parentMissionId) map.set(row.parentMissionId, row)
  return map
}

const DIFFICULTY_TOKENS = ['EXPERT_PLUS', 'EXPERT', 'HARD', 'NORMAL', 'EASY'] as const

export function missionText(description: string): string {
  let out = description.replace(/\b(\d+)\+ days\b/, (_, days: string) => `${formatDays(Number(days))}+`)
  for (const token of DIFFICULTY_TOKENS) {
    out = out.replace(new RegExp(`\\b${token}\\b`, 'g'), formatDifficulty(token))
  }
  return out
}
