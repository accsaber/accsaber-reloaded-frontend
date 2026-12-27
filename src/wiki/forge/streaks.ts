import type { MissionBand } from '@/types/api/missions'
import { formatOrdinal } from '@/utils/formatters'
import {
  complexityBand,
  mapStreakReference,
  referenceIndex,
  rolledCount,
  skillAnchor,
  streakTargetFor,
  TOP_TIER_SKILL,
  unprovenStreakFactor,
} from '@/wiki/missionSim'
import { anchorStage, complexityOf, eligibleMaps, MAP_TRIES, onSomeMap, threshold } from './mapPick'
import type { OwnScore } from './sources'
import { ownScores, stop, type ForgeDraft, type ForgeRun, type ForgeVisual } from './stages'

const MIN_STREAK = 3
const RECORD_STREAKS = 5

const STREAK_POOL = 30
const HEAD = 10
const SPIKE_FACTOR = 1.5
const MIN_SPIKE_SAMPLE = 5
const SPIKE_MULTIPLIER: Record<MissionBand, number> = { easy: 0.8, medium: 0.9, hard: 1.05, extreme: 1.3 }

interface UsualStreak {
  value: number
  index: number
  sample: number[]
  spiked: boolean
}

function usualStreak(scores: OwnScore[], band: MissionBand): UsualStreak | null {
  const top = scores
    .map((score) => score.streak115)
    .filter((streak) => streak > 0)
    .sort((a, b) => b - a)
    .slice(0, STREAK_POOL)
  if (!top.length) return null
  const sample = top.slice(0, HEAD)
  const middle = sample.length >> 1
  if (sample.length >= MIN_SPIKE_SAMPLE && sample[0] > sample[middle] * SPIKE_FACTOR) {
    return { value: Math.max(2, Math.round(sample[middle] * SPIKE_MULTIPLIER[band])), index: middle, sample, spiked: true }
  }
  const index = referenceIndex(top.length)
  return { value: top[index], index, sample, spiked: false }
}

function streakBasis({ value, index, sample, spiked }: UsualStreak): string {
  return spiked
    ? `Your ${sample[0]} is way over the ${sample[index]} you usually get, so we go by the middle of the list instead (${value}).`
    : `We go by your ${formatOrdinal(index + 1)} best (${value}), the top one could've been a lucky night.`
}

function streakBars({ sample, index }: UsualStreak, streak: number, where: string): ForgeVisual {
  return {
    kind: 'bars',
    props: {
      values: sample,
      highlightIndex: index,
      markerValue: streak,
      markerLabel: `asks for ${streak}`,
      caption: `your best streaks ${where}`,
    },
  }
}

export async function streakOnMap(run: ForgeRun): Promise<ForgeDraft> {
  const { category, band, sources } = run
  const anchor = skillAnchor(threshold(run).threshold, band, category.topAp, category.skillLevel)
  run.stages.push(anchorStage(run, anchor, false))
  const [maps, scores] = await Promise.all([eligibleMaps(run, anchor), ownScores(run)])
  return onSomeMap<ForgeDraft>(run, maps, MAP_TRIES, async (map) => {
    const complexity = complexityOf(map)
    const [from, to] = complexityBand(complexity)
    const here = usualStreak(scores.filter((score) => complexityOf(score.map) >= from && complexityOf(score.map) < to), band)
    const usual = here ?? usualStreak(scores, band)
    if (!usual) return 'no-streaks'
    const ability = here ? here.value : Math.round(usual.value * unprovenStreakFactor(complexity))
    if (ability < MIN_STREAK) return 'no-streaks-here'
    const records = (await sources.leaderboard(map.id))
      .map((entry) => entry.streak115)
      .filter((streak) => streak > 0)
      .sort((a, b) => b - a)
      .slice(0, RECORD_STREAKS)
    const reference = mapStreakReference(records, ability)
    const wanted = streakTargetFor(band, reference, category.skillLevel >= TOP_TIER_SKILL)
    const streak = Math.max(MIN_STREAK, Math.min(wanted, ability + 1))
    const basis = here
      ? `Your streaks from ${from} to ${to} complexity. ${streakBasis(here)}`
      : `You don't have a 115 streak from ${from} to ${to} complexity yet, so we take the ones from the whole category and lower them to ${ability}.`
    return {
      result: { map, values: { streak: String(streak) } },
      stages: [
        {
          label: 'Streaks',
          title: 'Read your streaks',
          note: `${basis} Then we look at the best ones on this map (${reference} or so) and ask for a part of that, one more than yours at most.`,
          visual: streakBars(usual, streak, here ? `from ${from} to ${to} complexity` : 'in this category'),
        },
      ],
    }
  })
}

export async function streaksInCategory(run: ForgeRun): Promise<ForgeDraft> {
  const { template, category, band } = run
  const usual = usualStreak(await ownScores(run), band)
  if (!usual || usual.value < MIN_STREAK) stop('no-streaks')
  const streak = Math.max(MIN_STREAK, streakTargetFor(band, usual.value, category.skillLevel >= TOP_TIER_SKILL))
  const [min, max] = template.counts as [number, number]
  const { center, count } = rolledCount(min, max, band)
  run.stages.push(
    {
      label: 'Streaks',
      title: 'Read your streaks',
      note: `${streakBasis(usual)} On ${band} it's ${Math.round((streak / usual.value) * 100)}% of that.`,
      visual: streakBars(usual, streak, 'in this category'),
    },
    {
      label: 'Count',
      title: 'Roll a count',
      note: `From ${min} to ${max} maps, more on the harder bands and with a bit of luck.`,
      visual: {
        kind: 'window',
        props: {
          min: min - 1,
          max: max + 1,
          windowMin: min,
          windowMax: max,
          markers: [{ value: center, label: 'center', muted: true }, { value: count, label: String(count) }],
          axisLabel: 'How many',
          integer: true,
        },
      },
    },
  )
  return { values: { streak: String(streak), count: String(count) }, mission: { targetValue: count } }
}
