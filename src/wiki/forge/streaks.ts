import type { MissionBand } from '@/types/api/missions'
import { formatOrdinal } from '@/utils/formatters'
import { clamp } from '@/utils/math'
import {
  activeCycles,
  complexityBand,
  mapStreakReference,
  MIN_CYCLES_BACK,
  reachedIndex,
  referenceIndex,
  skillAnchor,
  streakTargetFor,
  TOP_TIER_SKILL,
  unprovenStreakFactor,
  WEEKS_BACK,
} from '@/wiki/missionSim'
import { attempts, LATEST_ONLY, usualPbs } from './counts'
import { anchorStage, complexityOf, eligibleMaps, MAP_TRIES, onSomeMap, threshold } from './mapPick'
import { WEEK_DAYS, type OwnScore } from './sources'
import { askedBars, ownScores, stop, type ForgeDraft, type ForgeRun } from './stages'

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
          visual: askedBars(usual.sample, usual.index, streak, `your best streaks ${here ? `from ${from} to ${to} complexity` : 'in this category'}`),
        },
      ],
    }
  })
}

const SCORES_PER_PB = 0.3
const WEEKS_SHARE: Record<MissionBand, number> = { easy: 0.7, medium: 0.4, hard: 0.15, extreme: 0.05 }
const USUAL_SHARE: Record<MissionBand, number> = { easy: 0.7, medium: 1, hard: 1.3, extreme: 1.6 }

async function weeklyStreaks(run: ForgeRun, count: number): Promise<number[]> {
  const streaks = (await attempts(run)).flatMap(({ date, score, play }) => {
    const streak = score?.streak115 ?? (play?.scored ? play.streak115 : undefined)
    return streak === undefined ? [] : [{ date, streak }]
  })
  return activeCycles(streaks, ({ date }) => date, WEEK_DAYS, WEEKS_BACK)
    .map((week) => week.map(({ streak }) => streak).sort((a, b) => b - a)[count - 1] ?? 0)
    .sort((a, b) => b - a)
}

async function streakWithoutWeeks(run: ForgeRun, active: number): Promise<number> {
  const { band } = run
  const usual = usualStreak(await ownScores(run), band)
  if (!usual || usual.value < MIN_STREAK) stop('no-streaks')
  const streak = Math.max(MIN_STREAK, Math.round(usual.value * USUAL_SHARE[band]))
  run.stages.push({
    label: 'Streaks',
    title: 'Read your streaks',
    note: `We normally look at your streaks of each week, but you need scores in ${MIN_CYCLES_BACK} of the last ${WEEKS_BACK} and you have ${active}. So it's only 1 map. ${streakBasis(usual)} On ${band} it's ${Math.round(USUAL_SHARE[band] * 100)}% of that.`,
    visual: askedBars(usual.sample, usual.index, streak, 'your best streaks in this category'),
  })
  return streak
}

function streakFromWeeks(run: ForgeRun, weeks: number[], usual: number, count: number): number {
  const { band, category, template } = run
  const [min, max] = template.counts as [number, number]
  const index = reachedIndex(WEEKS_SHARE[band], weeks.length)
  const streak = weeks[index]
  const longest = count === 1 ? 'longest' : `${formatOrdinal(count)} longest`
  run.stages.push(
    {
      label: 'Count',
      title: 'Decide how many maps',
      note: `It's ${SCORES_PER_PB * 100}% of the PBs you usually get in a week in ${category.categoryName}, from ${min} to ${max}.${LATEST_ONLY}`,
      visual: {
        kind: 'figures',
        props: {
          items: [
            { label: 'PBs In A Usual Week', value: String(usual) },
            { label: 'Maps', value: String(count), strong: true },
          ],
        },
      },
    },
    {
      label: 'Streaks',
      title: 'Read your streaks',
      note: `Your ${longest} streak of each week you played, from the last ${WEEKS_BACK}. On ${band} you get one you'd reach in ${Math.round(WEEKS_SHARE[band] * 100)}% of those. This is an estimate, here we can't see scores you've already beaten unless the plugin saved them.`,
      visual: askedBars(weeks, index, streak, `${longest} streak of each week, best first`),
    },
  )
  return streak < MIN_STREAK ? stop('no-streaks') : streak
}

export async function streaksInCategory(run: ForgeRun): Promise<ForgeDraft> {
  const [min, max] = run.template.counts as [number, number]
  const usual = await usualPbs(run)
  const usualCount = clamp(Math.round(usual * SCORES_PER_PB), min, max)
  const weeks = await weeklyStreaks(run, usualCount)
  const known = weeks.length >= MIN_CYCLES_BACK
  const count = known ? usualCount : min
  const streak = known ? streakFromWeeks(run, weeks, usual, count) : await streakWithoutWeeks(run, weeks.length)
  return { values: { streak: String(streak), count: String(count) }, mission: { targetValue: count } }
}
