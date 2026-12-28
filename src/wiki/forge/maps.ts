import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MissionBand } from '@/types/api/missions'
import { formatAccuracy } from '@/utils/formatters'
import type { ChainStep } from '@/wiki/components/forge/ForgeChain.vue'
import {
  accuracyForNormalized,
  bandFromWeightedRatio,
  bandLiftedFloorAp,
  blendBands,
  blendSkillAndMap,
  capAtComplexityCeiling,
  capAtMapCeiling,
  capAtTopAp,
  complexityBand,
  COMPLEXITY_CAP_MULTIPLIER,
  daysSince,
  densityDampener,
  mapAwareTarget,
  minMeaningfulTarget,
  pbFreshnessBoost,
  realisticCeilingFraction,
  representativeNormalizedAp,
  skillAnchor,
  SKILL_FLOOR_FRACTION,
  targetAccuracy,
  TOP_AP_CAP_FACTOR,
  type LeaderboardEntry,
} from '@/wiki/missionSim'
import { anchorStage, complexityOf, eligibleMaps, MAP_TRIES, onSomeMap, recordOn, recordTooLow, threshold } from './mapPick'
import { lastPlayed, longestUnplayed, type OwnScore } from './sources'
import { bandRoll, fmtAp, ownScores, stop, type ForgeDraft, type ForgeRun, type ForgeStage } from './stages'

function targetSteps(
  run: ForgeRun,
  band: MissionBand,
  map: PublicMapDifficultyResponse,
  anchor: number,
  leaderboard: LeaderboardEntry[],
  scores: OwnScore[],
  pbAp: number | null,
): ChainStep[] {
  const { category } = run
  const complexity = complexityOf(map)
  const record = recordOn(map)
  const steps: ChainStep[] = [{ label: 'Starting Point', detail: 'before looking at the map', value: anchor }]
  const last = () => steps[steps.length - 1].value
  const raise = (label: string, detail: string, value: number) => {
    if (value > last()) steps.push({ label, detail, value })
  }
  const lower = (label: string, detail: string, value: number) => {
    if (value < last()) steps.push({ label, detail, value })
  }

  const spot = mapAwareTarget(leaderboard, category.skillLevel, pbAp, band)
  if (spot) {
    steps.push({
      label: 'Mix With the Map',
      detail: `players at your level are around #${spot.naturalIdx + 1} here and ${band} aims for #${spot.targetIdx + 1} (${fmtAp(spot.target)}), that's 70% and the starting point the other 30%`,
      value: blendSkillAndMap(anchor, spot.target),
    })
  }
  raise('Floor', `never under ${(SKILL_FLOOR_FRACTION[band] * 100).toFixed(1)}% of the starting point`, anchor * SKILL_FLOOR_FRACTION[band])
  if (pbAp) {
    raise('Beat Your Own Play', `you already have ${fmtAp(pbAp)} here`, bandLiftedFloorAp(pbAp, complexity, band))
  }
  lower(
    'Cap From Your Best Play',
    `${band} can't go over ${(TOP_AP_CAP_FACTOR[band] * 100).toFixed(1)}% of your ${fmtAp(category.topAp)} top play${category.skillLevel < 70 && band !== 'extreme' ? ", a bit lower as you're under 70 skill" : ''}`,
    capAtTopAp(last(), band, category.topAp, category.skillLevel),
  )
  lower(
    'Cap From the World Record',
    `never over ${(realisticCeilingFraction(band, category.skillLevel) * 100).toFixed(0)}% of the ${fmtAp(record)} record`,
    capAtMapCeiling(last(), complexity, band, category.skillLevel, record),
  )
  lower('Crowded Top', 'the top scores here are really close so we ask for a bit less', densityDampener(last(), band, record, pbAp))
  const usual = representativeNormalizedAp(scores, complexity)
  const [from, to] = complexityBand(complexity)
  lower(
    'Cap From Similar Maps',
    `you usually get around ${formatAccuracy(accuracyForNormalized(usual?.value ?? 0))} ${usual?.fromBand ? `from ${from} to ${to} complexity` : 'in this category'} and ${band} goes up to ${((COMPLEXITY_CAP_MULTIPLIER[band] - 1) * 100).toFixed(0)}% over that`,
    capAtComplexityCeiling(last(), complexity, band, usual?.value ?? null),
  )
  return steps
}

interface Climb {
  map: PublicMapDifficultyResponse
  pb: OwnScore | undefined
  band: MissionBand
  target: number
  accuracy: number | null
}

async function climbOnMap(
  run: ForgeRun,
  rebandFor: (pb: OwnScore | undefined, scores: OwnScore[]) => { band: MissionBand; stages: ForgeStage[] },
): Promise<Climb> {
  const { category, template, sources } = run
  const anchorOn = (band: MissionBand) => skillAnchor(threshold(run).threshold, band, category.topAp, category.skillLevel)
  const anchor = anchorOn(run.band)
  run.stages.push(anchorStage(run, anchor, false))
  const [maps, scores] = await Promise.all([eligibleMaps(run, anchor), ownScores(run)])
  return onSomeMap<Climb>(run, maps, MAP_TRIES, async (map) => {
    if (recordTooLow(run, map)) return 'low-record'
    const pb = scores.find((score) => score.map.id === map.id)
    const { band, stages } = rebandFor(pb, scores)
    const start = anchorOn(band)
    const steps = targetSteps(run, band, map, start, await sources.leaderboard(map.id), scores, pb?.ap ?? null)
    const target = steps[steps.length - 1].value
    if (pb && target <= pb.ap) return 'below-pb'
    if (target < minMeaningfulTarget(band, category.topAp, start)) return 'too-small'
    const accuracy = template.type === 'ACC_ON_MAP' ? targetAccuracy(target, complexityOf(map), category.topAp) : null
    return {
      result: { map, pb, band, target, accuracy },
      stages: [
        ...stages,
        {
          label: 'Target',
          title: 'Settle on a number',
          note: "We mix the starting point with what players at your level have on the map, and then make sure it's not too easy or too much for you.",
          visual: { kind: 'chain', props: { steps, accuracy } },
        },
      ],
    }
  })
}

export async function accOrApOnMap(run: ForgeRun): Promise<ForgeDraft> {
  const { band, map, target, accuracy } = await climbOnMap(run, (pb, scores) => {
    if (!pb || run.forced) return { band: run.band, stages: [] }
    const derived = bandFromWeightedRatio(pb.weightedAp, Math.max(...scores.map((score) => score.weightedAp)))
    const blended = blendBands(run.band, derived)
    return {
      band: blended,
      stages: [
        {
          label: 'Your play',
          title: 'Check your own score',
          note: `You already have ${fmtAp(pb.ap)} on this map and next to your best plays that looks ${derived} to beat. The band is now 60% the one from before and 40% that.`,
          visual: bandRoll(blended, blended === run.band ? "so it doesn't change" : `instead of ${run.band}`),
        },
      ],
    }
  })
  return {
    band,
    map,
    values: { acc: formatAccuracy(accuracy ?? 0), ap: Math.round(target).toLocaleString() },
  }
}

function pbBand(run: ForgeRun, pb: OwnScore | undefined): { band: MissionBand; stages: ForgeStage[] } {
  if (pb || run.band === 'easy') return { band: run.band, stages: [] }
  return {
    band: 'easy',
    stages: [
      {
        label: 'Your play',
        title: 'First time on this map',
        note: `Any score is a PB here, so giving you ${run.band} XP for it would be a bit much. It goes down to easy.`,
        visual: bandRoll('easy', `instead of ${run.band}`),
      },
    ],
  }
}

function pbBoost(pb: OwnScore | undefined): ForgeDraft['boost'] {
  if (!pb) return undefined
  const days = daysSince(pb.timeSet)
  return {
    label: 'Fresh PB',
    value: pbFreshnessBoost(days),
    note: `Newer PBs are harder to beat so they give up to 1.3x. Yours is ${days} days old and at 180 it's back to 1x.`,
  }
}

export async function newPb(run: ForgeRun): Promise<ForgeDraft> {
  const { band, map, pb } = await climbOnMap(run, (score) => pbBand(run, score))
  return { band, map, boost: pbBoost(pb) }
}

async function mostPlayedMap(run: ForgeRun): Promise<PublicMapDifficultyResponse> {
  const played = lastPlayed(await run.sources.pool(run.category.categoryId))
  const counts = await Promise.all(played.map(async (map) => (await run.sources.scoresThisWeek(map.id)).length))
  const most = Math.max(...counts)
  if (!most) stop('nothing-played')
  const map = played[counts.indexOf(most)]
  run.stages.push({
    label: 'Map',
    title: 'Find the most played map',
    note: `${most} new scores this week. Here we only check the last ${played.length} maps with activity, the real one checks the top 400 players on every ranked map so it could be a different one.`,
    visual: { kind: 'maps', props: { total: played.length, sample: played, picked: map } },
  })
  return map
}

async function leastPlayedMap(run: ForgeRun): Promise<PublicMapDifficultyResponse> {
  const unplayed = longestUnplayed(await run.sources.pool(run.category.categoryId))
  const [{ map, since }] = unplayed
  run.stages.push({
    label: 'Map',
    title: 'Find the least played map',
    note: `The one that's gone the longest without a new score, since ${new Date(since).toLocaleDateString()}. New maps count from the day they got ranked. Here we check scores from anyone, the real one only checks the top 400 players so it could be a different one.`,
    visual: { kind: 'maps', props: { total: unplayed.length, sample: unplayed.map((entry) => entry.map), picked: map } },
  })
  return map
}

export async function mapOfTheWeek(run: ForgeRun): Promise<ForgeDraft> {
  const map = await (run.template.popular ? mostPlayedMap(run) : leastPlayedMap(run))
  const pb = (await ownScores(run)).find((score) => score.map.id === map.id)
  const { band, stages } = pbBand(run, pb)
  run.stages.push(...stages)
  return { band, map, boost: pbBoost(pb) }
}

export async function mapOfTheDay(run: ForgeRun): Promise<ForgeDraft> {
  const map = await run.sources.mapOfTheDay()
  if (!map) stop('no-map-of-the-day')
  run.stages.push({
    label: 'Map',
    title: 'Check the map of the day',
    note: 'Same one for everyone today.',
    visual: { kind: 'maps', props: { total: 1, sample: [map], picked: map } },
  })
  return { map }
}
