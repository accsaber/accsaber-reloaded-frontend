import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MilestoneCompletionResponse } from '@/types/api/milestones'
import { resolveMilestoneGlyph } from '@/utils/milestoneIcons'
import type { PublicStaffUserResponse } from '@/types/api/staff'
import type { PublicClanResponse } from '@/types/api/clans'
import type { SupporterTier } from '@/types/api/supporters'
import type { LeaderboardResponse, ScoreResponse, XpLeaderboardResponse } from '@/types/api/users'
import type { CategoryCode, DifficultyScoreDisplay, MapDisplay, MilestoneDisplay, PlayerDisplay, ScoreDisplay, ScoreFeedEntry, UserRefDisplay, XpPlayerDisplay } from '@/types/display'
import { pickCoverFallback, pickCoverUrl } from '@/utils/media'

export function formatDifficulty(diff: string): string {
  switch (diff) {
    case 'EASY': return 'Easy'
    case 'NORMAL': return 'Normal'
    case 'HARD': return 'Hard'
    case 'EXPERT': return 'Expert'
    case 'EXPERT_PLUS': return 'Expert+'
    default: return diff
  }
}

export type FlatUserRef = {
  userId: string
  avatarUrl?: string | null
  cdnAvatarUrl?: string | null
  country?: string | null
  supporterTier?: SupporterTier | null
  clan?: PublicClanResponse | null
} & ({ userName: string } | { name: string })

export function toUserRef(source: UserRefDisplay | FlatUserRef): UserRefDisplay {
  if ('userId' in source) {
    return {
      id: source.userId,
      name: 'userName' in source ? source.userName : source.name,
      avatarUrl: source.avatarUrl ?? null,
      cdnAvatarUrl: source.cdnAvatarUrl ?? null,
      country: source.country ?? null,
      supporterTier: source.supporterTier ?? null,
      clan: source.clan ?? null,
    }
  }
  return {
    id: source.id,
    name: source.name,
    avatarUrl: source.avatarUrl ?? null,
    cdnAvatarUrl: source.cdnAvatarUrl ?? null,
    country: source.country ?? null,
    supporterTier: source.supporterTier ?? null,
    clan: source.clan ?? null,
  }
}

export function toStaffUserDisplay(staff: PublicStaffUserResponse): UserRefDisplay {
  return {
    id: staff.userId ?? '',
    name: staff.username ?? '',
    avatarUrl: staff.avatarUrl,
    cdnAvatarUrl: staff.cdnAvatarUrl,
  }
}

export function toPlayerDisplay(entry: LeaderboardResponse): PlayerDisplay {
  return {
    userId: entry.userId,
    player: toUserRef(entry),
    rank: entry.ranking,
    countryRank: entry.countryRanking,
    rankChange: entry.rankingLastWeek != null ? entry.rankingLastWeek - entry.ranking : null,
    ap: entry.ap,
    avgAccuracy: entry.averageAcc,
    rankedPlays: entry.rankedPlays,
    playerInactive: entry.playerInactive,
  }
}

export function toXpPlayerDisplay(entry: XpLeaderboardResponse): XpPlayerDisplay {
  return {
    userId: entry.player.id,
    player: { ...entry.player, supporterTier: entry.supporterTier },
    rank: entry.ranking,
    countryRank: entry.countryRanking,
    rankChange: entry.rankingLastWeek != null ? entry.rankingLastWeek - entry.ranking : null,
    totalXp: entry.totalXp,
    level: entry.level,
    playerInactive: entry.playerInactive,
  }
}

export function toScoreDisplay(
  score: ScoreResponse,
  modifierNames: string[],
  categoryCode?: CategoryCode,
): ScoreDisplay {
  return {
    scoreId: score.id,
    mapId: score.mapId,
    mapDifficultyId: score.mapDifficultyId,
    beatsaverCode: score.beatsaverCode ?? null,
    characteristic: score.characteristic,
    rawDifficulty: score.difficulty,
    mapName: score.songName ?? 'Unknown Map',
    mapSubName: score.songSubName ?? null,
    difficulty: formatDifficulty(score.difficulty),
    categoryCode: categoryCode ?? 'overall',
    coverUrl: pickCoverUrl(score),
    coverFallbackUrl: pickCoverFallback(score),
    leaderboardRank: score.rank,
    score: score.score,
    accuracy: score.accuracy,
    ap: score.ap,
    weightedAp: score.weightedAp,
    complexity: score.complexity ?? null,
    modifiers: modifierNames,
    date: score.timeSet,
    pauses: score.pauses ?? undefined,
    streak115: score.streak115 ?? undefined,
    maxStreak115: score.maxStreak115 ?? null,
    playCount: score.playCount ?? undefined,
    lastPlayedAt: score.lastPlayedAt ?? null,
    blScoreId: score.blScoreId ?? undefined,
    ssScoreId: score.ssScoreId ?? undefined,
    hasReplay: score.hasReplay,
  }
}

export function toScoreFeedEntry(
  raw: ScoreResponse,
  modifierNames: string[],
  categoryCode?: CategoryCode,
  key: string = raw.id,
): ScoreFeedEntry {
  return {
    key,
    userId: raw.userId,
    player: toUserRef(raw),
    mapId: raw.mapId,
    mapDifficultyId: raw.mapDifficultyId,
    beatsaverCode: raw.beatsaverCode ?? null,
    characteristic: raw.characteristic,
    rawDifficulty: raw.difficulty,
    mapName: raw.songName ?? 'Unknown Map',
    mapSubName: raw.songSubName ?? null,
    artistName: raw.songAuthor ?? '',
    mapAuthor: raw.mapAuthor ?? '',
    coverUrl: pickCoverUrl(raw),
    coverFallbackUrl: pickCoverFallback(raw),
    difficulty: formatDifficulty(raw.difficulty),
    categoryCode: categoryCode ?? 'overall',
    rank: raw.rank,
    score: raw.score,
    accuracy: raw.accuracy,
    ap: raw.ap,
    modifiers: modifierNames,
    misses: raw.misses ?? 0,
    badCuts: raw.badCuts ?? 0,
    wallHits: raw.wallHits ?? 0,
    bombHits: raw.bombHits ?? 0,
    streak115: raw.streak115 ?? 0,
    timeSet: raw.timeSet ?? raw.createdAt,
  }
}

export function toMapDisplay(
  diff: PublicMapDifficultyResponse,
  getCategoryCode: (id: string) => CategoryCode | undefined,
): MapDisplay {
  return {
    id: diff.mapId,
    difficultyId: diff.id,
    songName: diff.songName,
    songSubName: diff.songSubName,
    artistName: diff.songAuthor,
    mapperName: diff.mapAuthor,
    coverUrl: pickCoverUrl(diff),
    coverFallbackUrl: pickCoverFallback(diff),
    complexity: diff.complexity ?? 0,
    categoryCode: getCategoryCode(diff.categoryId) ?? 'overall',
    difficulty: diff.difficulty,
    characteristic: diff.characteristic,
    totalScores: diff.statistics?.totalScores,
    rankedAt: diff.rankedAt ?? undefined,
    beatsaverCode: diff.beatsaverCode ?? undefined,
  }
}

export function toDifficultyScoreDisplay(
  score: ScoreResponse,
  modifierNames: string[],
): DifficultyScoreDisplay {
  return {
    id: score.id,
    rank: score.rank,
    countryRank: score.countryRank,
    userId: score.userId,
    player: toUserRef(score),
    accuracy: score.accuracy,
    score: score.score,
    ap: score.ap,
    weightedAp: score.weightedAp,
    modifiers: modifierNames,
    date: score.timeSet,
    blScoreId: score.blScoreId ?? undefined,
    ssScoreId: score.ssScoreId ?? undefined,
    hasReplay: score.hasReplay,
    pauses: score.pauses,
    streak115: score.streak115,
    maxStreak115: score.maxStreak115 ?? null,
    playCount: score.playCount,
    lastPlayedAt: score.lastPlayedAt ?? null,
  }
}

export function toMilestoneDisplay(m: MilestoneCompletionResponse, categoryCode?: CategoryCode): MilestoneDisplay {
  return {
    id: m.milestoneId,
    setId: m.setId,
    title: m.title,
    description: m.description,
    type: m.type,
    tier: m.tier,
    glyph: resolveMilestoneGlyph(m.iconGroup, m.querySpec),
    xp: m.xp,
    targetValue: m.targetValue,
    userProgress: m.userProgress,
    normalizedProgress: m.userNormalizedProgress ?? null,
    completionPercent: m.completionPercentage,
    isCompleted: m.userCompleted,
    completedAt: m.userCompletedAt ?? null,
    categoryCode,
    positionX: m.positionX ?? 0,
    positionY: m.positionY ?? 0,
    rewards: m.rewards ?? [],
  }
}

export function milestoneScoreAccuracy(m: MilestoneCompletionResponse): number | null {
  if (!m.userCompleted || !m.achievedWithScoreId || !m.score || !m.maxScore) return null
  return m.score / m.maxScore
}
