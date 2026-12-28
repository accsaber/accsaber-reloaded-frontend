import type { CategoryCode } from '@/types/display'
import type { MissionBand } from '@/types/api/missions'
import { formatDifficulty } from '@/utils/mappers'
import { bandMultiplier, baseXp, rolledBand } from '@/wiki/missionSim'
import { cuts115, newScores, noRestarts, playCount, playtime, xpGoal } from './counts'
import { accOrApOnMap, mapOfTheDay, mapOfTheWeek, newPb } from './maps'
import { comeback, nearPb, newTopPlay, pbAccGain, stalePb } from './ownScores'
import { passPlayer, snipeOnMap, takeBack } from './players'
import { accFloor, halfPb, minCut, trailingPb, weakSpot } from './recorded'
import type { ForgeSources } from './sources'
import {
  bandRoll,
  ForgeStop,
  pickOne,
  type ForgeCategory,
  type ForgeDraft,
  type ForgeFailure,
  type ForgeProfile,
  type ForgeRun,
  type ForgeStage,
} from './stages'
import { streakOnMap, streaksInCategory } from './streaks'
import { hasCategory, slotTemplates, type ForgeMissionType, type MissionTemplate } from './templates'

const MIN_XP_GOAL_REWARD = 50

const BUILDERS: Record<ForgeMissionType, (run: ForgeRun) => Promise<ForgeDraft>> = {
  PLAY_N_MAPS: playCount,
  NO_PAUSE_N: playCount,
  BATCH_PLAY_N: playCount,
  SCORES_N: newScores,
  XP_IN_WINDOW: xpGoal,
  NO_RESTART_STREAK_N: noRestarts,
  PLAYTIME_IN_WINDOW: playtime,
  CUTS_115_N: cuts115,
  STALE_PB_N: stalePb,
  NEAR_PB_ON_MAP: nearPb,
  NEW_TOP_PLAY_N: newTopPlay,
  PB_ACC_GAIN: pbAccGain,
  COMEBACK_PB: comeback,
  STREAK_N_IN_CATEGORY: streaksInCategory,
  ACC_ON_MAP: accOrApOnMap,
  AP_ON_MAP: accOrApOnMap,
  PB_SPECIFIC_MAP: (run) => (run.template.popular === undefined ? newPb(run) : mapOfTheWeek(run)),
  PLAY_SPECIFIC_MAP: mapOfTheDay,
  SNIPE_PLAYER_ON_MAP: (run) => (run.template.days ? takeBack(run) : snipeOnMap(run)),
  STREAK_ON_MAP: streakOnMap,
  SNIPE_PLAYER_N_MAPS: passPlayer,
  MIN_CUT_ON_MAP: minCut,
  ACC_FLOOR_ON_MAP: accFloor,
  HALF_PB_ON_MAP: halfPb,
  TRAILING_PB_ON_MAP: trailingPb,
  NOTE_GROUP_ACC_ON_MAP: weakSpot,
}

function templateStage({ slot, code, weight }: MissionTemplate): ForgeStage {
  const templates = slotTemplates(slot)
  const total = templates.reduce((sum, template) => sum + template.weight, 0)
  const odds = ((weight / total) * 100).toFixed(1)
  const notes = {
    first: `The first daily is one of these ${templates.length}, we can make them for almost anyone. This one has a ${odds}% chance.`,
    second: `The second daily is one of these ${templates.length}, with a ${odds}% chance for this one. If we can't make it for you we try another.`,
    weekly: `Any of these ${templates.length}, all with the same chance. You won't get the same one for two categories.`,
  }
  return {
    label: 'Mission',
    title: 'Pick a mission',
    note: notes[slot],
    visual: {
      kind: 'roll',
      props: {
        segments: templates.map((template) => ({
          key: template.code,
          label: template.name,
          weight: template.weight,
          active: template.code === code,
        })),
        caption: slot === 'weekly' ? `out of ${templates.length} weeklies` : `out of ${templates.length} for the ${slot} daily`,
      },
    },
  }
}

function categoryStage({ categories }: ForgeProfile, { slot }: MissionTemplate, chosen: ForgeCategory): ForgeStage {
  return {
    label: 'Category',
    title: 'Pick a category',
    note: slot === 'weekly'
      ? `You get a weekly for each category you've played and this one is for ${chosen.categoryName}.`
      : `Any category you've played. We try to not give you the same one on both dailies.`,
    visual: {
      kind: 'figures',
      props: {
        items: categories.map((category) => ({
          label: category.categoryName,
          value: `${category.rankedPlays.toLocaleString()} plays`,
          strong: category === chosen,
        })),
      },
    },
  }
}

function rollBand({ slot, type }: MissionTemplate, { categories }: ForgeProfile): {
  band: MissionBand
  forced: boolean
  note: string
  caption: string
} {
  if (type === 'PLAY_SPECIFIC_MAP') {
    return { band: 'easy', forced: true, note: 'Always easy, you only have to pass the map.', caption: 'every day' }
  }
  if (type === 'XP_IN_WINDOW') {
    return {
      band: pickOne<MissionBand>(['easy', 'medium']),
      forced: false,
      note: 'XP goals are only easy or medium, 50/50.',
      caption: 'at a 50% chance',
    }
  }
  if (type === 'TRAILING_PB_ON_MAP' || (slot === 'weekly' && Math.random() < 1 / categories.length)) {
    return {
      band: 'extreme',
      forced: true,
      note: type === 'TRAILING_PB_ON_MAP' ? 'This mission only exists on extreme.' : 'One of your weeklies is always extreme and this is the one.',
      caption: 'once a week',
    }
  }
  return {
    band: rolledBand(),
    forced: false,
    note: '30% for easy, 40% medium, 25% hard and 5% extreme.',
    caption: 'the bigger the bar the more likely it is',
  }
}

function rewardStage({ template, category }: ForgeRun, band: MissionBand, boost: ForgeDraft['boost']): { xp: number; stage: ForgeStage } {
  const base = baseXp(template, category.skillLevel)
  const multiplier = bandMultiplier(template, band)
  const rolled = Math.round(base * template.xpMultiplier * multiplier * (boost?.value ?? 1))
  const xp = template.type === 'XP_IN_WINDOW' ? Math.max(rolled, MIN_XP_GOAL_REWARD) : rolled
  return {
    xp,
    stage: {
      label: 'Reward',
      title: 'Work out the reward',
      note: `Your ${Math.round(category.skillLevel)} skill${hasCategory(template) ? ` in ${category.categoryName}` : ''} gives you ${Math.round(base)} XP to start with, and the type of mission and the band multiply it.${boost ? ` ${boost.note}` : ''}`,
      visual: {
        kind: 'figures',
        props: {
          items: [
            { label: 'Your Skill', value: `${Math.round(base)} XP` },
            { label: 'Mission', value: `${template.xpMultiplier.toFixed(2)}x` },
            { label: 'Band', value: `${multiplier.toFixed(2)}x` },
            ...(boost ? [{ label: boost.label, value: `${boost.value.toFixed(2)}x` }] : []),
            { label: 'Reward', value: `${xp.toLocaleString()} XP`, strong: true },
          ],
        },
      },
    },
  }
}

function describe({ template, category }: ForgeRun, { map, player, values }: ForgeDraft): string {
  const words: Record<string, string> = {
    category: category.categoryName,
    map: map ? `${map.songName} (${formatDifficulty(map.difficulty)})` : '',
    player: player?.name ?? '',
    s: values?.count === '1' ? '' : 's',
    ...values,
  }
  return template.description.replace(/\{(\w+)\}/g, (_, word: string) => words[word])
}

function resultStage(run: ForgeRun, draft: ForgeDraft, band: MissionBand, xp: number): ForgeStage {
  const { template, category } = run
  return {
    label: 'Result',
    title: 'The mission',
    note: 'This is how it looks in your missions menu.',
    visual: {
      kind: 'mission',
      props: {
        mission: {
          id: 'wiki-forge',
          name: template.name,
          description: describe(run, draft),
          type: template.type,
          pool: template.slot === 'weekly' ? 'weekly' : 'daily',
          band,
          status: 'active',
          xpReward: xp,
          categoryCode: hasCategory(template) ? (category.categoryCode as CategoryCode) : undefined,
          targetMap: draft.map,
          targetPlayer: draft.player,
          progressValue: 0,
          ...draft.mission,
        },
      },
    },
  }
}

export async function buildMission(
  profile: ForgeProfile,
  template: MissionTemplate,
  sources: ForgeSources,
): Promise<{ stages: ForgeStage[]; failure: ForgeFailure | null }> {
  const scoped = hasCategory(template)
  const category = scoped ? pickOne(profile.categories) : profile.overall
  const { band, forced, note, caption } = rollBand(template, profile)
  const stages: ForgeStage[] = [
    templateStage(template),
    ...(scoped ? [categoryStage(profile, template, category)] : []),
    { label: 'Band', title: 'Roll a band', note, visual: bandRoll(band, caption) },
  ]
  const run: ForgeRun = { profile, template, category, band, forced, sources, stages }
  try {
    const draft = await BUILDERS[template.type](run)
    const reward = rewardStage(run, draft.band ?? band, draft.boost)
    stages.push(reward.stage, resultStage(run, draft, draft.band ?? band, reward.xp))
    return { stages, failure: null }
  } catch (err) {
    if (err instanceof ForgeStop) return { stages, failure: err.reason }
    throw err
  }
}
