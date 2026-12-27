import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MissionBand } from '@/types/api/missions'
import type { ScoreResponse } from '@/types/api/users'
import { formatAccuracy } from '@/utils/formatters'
import {
  ageAdjustedAp,
  bandLiftedFloorAp,
  blendSkillAndMap,
  capAtTopAp,
  daysSince,
  densityDampener,
  liftedSkillLevel,
  mapAwareTarget,
  SKILL_FLOOR_FRACTION,
  SNIPE_BAND_FRACTION,
  SNIPE_FLOOR_FRACTION,
  SNIPE_MAX_SKILL_DISTANCE,
  SNIPE_SLACK,
  snipeBoost,
  type LeaderboardEntry,
} from '@/wiki/missionSim'
import { anchorStage, complexityOf, eligibleMaps, onSomeMap, recordOn, recordTooLow, threshold } from './mapPick'
import { previousAccuracy } from './ownScores'
import { lastPlayed, type OwnScore } from './sources'
import { fmtAp, ownScores, pickOne, stop, type ForgeDraft, type ForgeRun } from './stages'

const SNIPE_TRIES = 8
const CLOSEST = 3
const BOARD_ROWS = 14
const NEIGHBOURS = 25
const CHECKED_PLAYERS = 8
const MIN_MAPS_AHEAD = 6
const MAPS_TO_PASS: Record<MissionBand, number> = { easy: 1, medium: 1, hard: 2, extreme: 3 }

interface SnipeWindow {
  target: number
  floor: number
  cap: number
}

function snipeWindow(
  run: ForgeRun,
  map: PublicMapDifficultyResponse,
  leaderboard: LeaderboardEntry[],
  anchor: number,
  skill: number,
  pb: OwnScore | undefined,
): SnipeWindow | null {
  const { band, category } = run
  const cap = (ap: number) => capAtTopAp(ap, band, category.topAp, skill)
  const floor = anchor * SKILL_FLOOR_FRACTION[band]
  if (pb) {
    const lifted = Math.max(bandLiftedFloorAp(pb.ap, complexityOf(map), band), floor)
    const target = densityDampener(cap(lifted), band, recordOn(map), pb.ap)
    return target <= pb.ap ? null : { target, floor: pb.ap, cap: target }
  }
  const spot = mapAwareTarget(leaderboard, skill, null, band)
  const mixed = Math.max(blendSkillAndMap(anchor, spot?.target ?? null), floor)
  const target = densityDampener(cap(mixed), band, recordOn(map), null)
  return { target, floor: target * SNIPE_FLOOR_FRACTION[band], cap: cap(target * SNIPE_SLACK[band]) }
}

function rejection(entry: LeaderboardEntry, { floor, cap }: SnipeWindow, skill: number, maxDistance: number): string | null {
  if (entry.ap > cap) return 'too far up'
  if (entry.ap < floor) return 'too easy'
  return Math.abs((entry.skillLevel ?? 0) - skill) > maxDistance ? 'skill too different' : null
}

export async function snipeOnMap(run: ForgeRun): Promise<ForgeDraft> {
  const { profile, category, band, sources } = run
  const anchor = threshold(run).threshold * SNIPE_BAND_FRACTION[band]
  const skill = liftedSkillLevel(category, profile.categories)
  const maxDistance = SNIPE_MAX_SKILL_DISTANCE[band]
  run.stages.push(anchorStage(run, anchor, true))
  const [maps, scores] = await Promise.all([eligibleMaps(run, anchor), ownScores(run)])
  return onSomeMap<ForgeDraft>(run, maps, SNIPE_TRIES, async (map) => {
    if (recordTooLow(run, map)) return 'low-record'
    const pb = scores.find((score) => score.map.id === map.id)
    const leaderboard = await sources.leaderboard(map.id)
    const window = snipeWindow(run, map, leaderboard, anchor, skill, pb)
    if (!window) return 'no-snipe'
    const rows = leaderboard
      .map((entry, index) => ({ ...entry, rank: index + 1, reason: rejection(entry, window, skill, maxDistance) }))
      .filter((entry) => entry.userId !== profile.userId)
    const viable = rows
      .filter((entry) => !entry.reason && entry.ap > (pb?.ap ?? 0))
      .sort((a, b) => Math.abs(a.ap - window.target) - Math.abs(b.ap - window.target))
    if (!viable.length) return 'no-snipe'
    const rival = pickOne(viable.slice(0, CLOSEST))
    const start = Math.max(0, Math.min(rows.indexOf(rival) - BOARD_ROWS / 2, rows.length - BOARD_ROWS))
    const distance = pb
      ? Math.max(rival.ap - ageAdjustedAp(pb.ap, daysSince(pb.timeSet), category.topAp), 0)
      : Math.max(bandLiftedFloorAp(rival.ap, complexityOf(map), band) - rival.ap, 0)
    return {
      result: {
        map,
        player: { id: rival.userId, name: rival.name },
        boost: snipeDistanceBoost(distance),
        mission: { targetAp: rival.ap, targetAcc: rival.accuracy * 100 },
      },
      stages: [
        {
          label: 'Rival',
          title: 'Find someone to beat',
          note: `Scores close to the target, from players within ${maxDistance} skill of you. You get one of the ${CLOSEST} closest at random.`,
          visual: {
            kind: 'board',
            props: {
              entries: rows
                .slice(start, start + BOARD_ROWS)
                .map((entry) => ({ ...entry, viable: !entry.reason, picked: entry === rival })),
              ...window,
              userSkill: skill,
              maxSkillDistance: maxDistance,
            },
          },
        },
      ],
    }
  })
}

function snipeDistanceBoost(distance: number): ForgeDraft['boost'] {
  return {
    label: 'Distance',
    value: snipeBoost(distance),
    note: `The gap adds up to 1.5x, this one counts as ${fmtAp(distance)}.`,
  }
}

async function neighbours({ category }: ForgeRun): Promise<{ id: string; name: string }[]> {
  const { getLeaderboard } = await import('@/api/leaderboards')
  const page = Math.floor((category.ranking - 1) / NEIGHBOURS)
  const { content } = await getLeaderboard(category.categoryId, { page, size: NEIGHBOURS })
  return content.map((row) => ({ id: row.userId, name: row.userName }))
}

async function clanmates({ profile }: ForgeRun): Promise<{ id: string; name: string }[]> {
  const [{ getUser }, { getClanMembers }] = await Promise.all([import('@/api/users'), import('@/api/clans')])
  const { clan } = await getUser(profile.userId)
  return clan ? (await getClanMembers(clan.id, { page: 0, size: 100 })).content : stop('no-clan')
}

export async function passPlayer(run: ForgeRun): Promise<ForgeDraft> {
  const { profile, template, category, band } = run
  const maxDistance = SNIPE_MAX_SKILL_DISTANCE[band]
  const [{ getUserSkill }, { getClosestScores }, players] = await Promise.all([
    import('@/api/users'),
    import('@/api/snipe'),
    template.clanmate ? clanmates(run) : neighbours(run),
  ])
  const checked = players
    .filter((player) => player.id !== profile.userId)
    .map((player) => ({ player, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, CHECKED_PLAYERS)
  const compared = await Promise.all(
    checked.map(async ({ player }) => {
      const { skills } = await getUserSkill(player.id)
      const skill = skills.find((entry) => entry.categoryCode === category.categoryCode)?.skillLevel ?? 0
      if (Math.abs(skill - category.skillLevel) > maxDistance) return []
      const { totalElements } = await getClosestScores(profile.userId, player.id, { category: category.categoryCode, page: 0, size: 1 })
      return totalElements >= MIN_MAPS_AHEAD ? [{ player, skill, ahead: totalElements }] : []
    }),
  )
  const ahead = compared.flat()
  if (!ahead.length) stop('nobody-ahead')
  const rival = pickOne(ahead)
  const count = MAPS_TO_PASS[band]
  run.stages.push({
    label: 'Rival',
    title: template.clanmate ? 'Find a clanmate to pass' : 'Find a player to pass',
    note: `${template.clanmate ? 'A clanmate' : 'Someone'} within ${maxDistance} skill of you and ahead on at least ${MIN_MAPS_AHEAD} ${category.categoryName} maps, so you have a few to choose from. Here we only check ${CHECKED_PLAYERS} players${template.clanmate ? ' from your clan' : ' near your rank'}, the real one checks more.`,
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'Your Skill', value: String(Math.round(category.skillLevel)) },
          { label: 'Their Skill', value: String(Math.round(rival.skill)) },
          { label: 'Ahead On', value: `${rival.ahead} maps` },
          { label: 'To Pass', value: String(count), strong: true },
        ],
      },
    },
  })
  return { player: rival.player, values: { count: String(count) }, mission: { targetValue: count } }
}

function passedBy(theirs: ScoreResponse, mine: OwnScore): boolean {
  return theirs.userId !== mine.userId
    && theirs.score > mine.score
    && theirs.timeSet > mine.timeSet
    && (previousAccuracy(theirs) ?? 0) <= mine.accuracy
}

export async function takeBack(run: ForgeRun): Promise<ForgeDraft> {
  const { category, band, sources } = run
  const maxDistance = SNIPE_MAX_SKILL_DISTANCE[band]
  const scores = await ownScores(run)
  const maps = lastPlayed(scores.map((score) => score.map))
  const passes = (
    await Promise.all(
      maps.map(async (map) => {
        const mine = scores.find((score) => score.map.id === map.id) as OwnScore
        return (await sources.scoresThisWeek(map.id))
          .filter((theirs) => passedBy(theirs, mine) && Math.abs((theirs.skillLevel ?? 0) - category.skillLevel) <= maxDistance)
          .map((theirs) => ({ theirs, mine }))
      }),
    )
  ).flat()
  if (!passes.length) stop('nobody-passed')
  const { theirs, mine } = pickOne(passes)
  const distance = Math.max(theirs.ap - mine.ap, 0)
  run.stages.push(
    {
      label: 'Map',
      title: 'Find who passed you',
      note: `Someone within ${maxDistance} skill of you beat your score here in the last 7 days${passes.length === 1 ? '' : ` (there were ${passes.length} to choose from)`}. We only check your last ${maps.length} maps with activity, the real one checks them all.`,
      visual: { kind: 'maps', props: { total: maps.length, sample: maps, picked: mine.map } },
    },
    {
      label: 'Rival',
      title: 'Compare the scores',
      note: `${theirs.userName} is ${fmtAp(distance)} ahead of you.`,
      visual: {
        kind: 'figures',
        props: {
          items: [
            { label: 'Your Score', value: `${formatAccuracy(mine.accuracy)} (${fmtAp(mine.ap)})` },
            { label: 'Their Score', value: `${formatAccuracy(theirs.accuracy)} (${fmtAp(theirs.ap)})`, strong: true },
          ],
        },
      },
    },
  )
  return {
    map: mine.map,
    player: { id: theirs.userId, name: theirs.userName },
    boost: snipeDistanceBoost(distance),
    mission: { targetAp: theirs.ap, targetAcc: theirs.accuracy * 100 },
  }
}
