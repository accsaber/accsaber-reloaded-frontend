import type { PlayResponse } from '@/types/api/plays'
import { mergeAttempts, type Attempt } from '@/utils/attempts'
import { BEST_CUT } from '@/utils/cuts'
import { daysSince } from '@/utils/formatters'
import { clamp } from '@/utils/math'
import { bandMultiplier, byCycle, PACE_SHARE, usualOf } from '@/wiki/missionSim'
import { askedBars, stop, type ForgeDraft, type ForgeRun } from './stages'
import { hasCategory, type ForgeMissionType } from './templates'

const RECORDED_DAYS = 14
const CUT_SAMPLE = 5
const MIN_CUT_PLAYS = 3
const MIN_XP_GOAL = 100
export const LATEST_ONLY = ' The real one can be a bit higher, here we only see your current PB on each map.'

const isWeekly = ({ template }: ForgeRun) => template.slot === 'weekly'
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const amount = (value: number, unit: string) => `${value.toLocaleString()} ${value === 1 ? unit.replace(/s\b/, '') : unit}`
const roundTo = (step: number, value: number) => Math.round(value / step) * step

function countPerCycle(run: ForgeRun, items: { date: string }[]): number[] {
  return byCycle(items, isWeekly(run)).map((cycle) => cycle.length)
}

export async function attempts({ profile, template, category, sources }: ForgeRun): Promise<Attempt[]> {
  const [scores, plays] = await Promise.all([sources.latestScores(profile.userId), sources.plays(profile.userId)])
  const all = mergeAttempts(scores, plays)
  return hasCategory(template)
    ? all.filter(({ score, play }) => (score?.categoryId ?? play?.map.categoryId) === category.categoryId)
    : all
}

async function recordedPlays(run: ForgeRun): Promise<PlayResponse[]> {
  const plays = (await attempts(run)).flatMap(({ play }) => play ?? [])
  if (!plays.some((play) => daysSince(play.endedAt) < RECORDED_DAYS)) stop('no-plays')
  return plays
}

function pace(run: ForgeRun, perCycle: number[]) {
  const active = perCycle.filter((value) => value > 0).sort((a, b) => a - b)
  const [cycle, window] = isWeekly(run) ? ['week', '4 weeks'] : ['day', '30 days']
  return { active, usual: usualOf(active), cycle, window }
}

const UP_TO_MAX = new Set<ForgeMissionType>(['PLAY_N_MAPS', 'NO_PAUSE_N', 'BATCH_PLAY_N', 'CUTS_115_N', 'PLAYTIME_IN_WINDOW', 'NO_RESTART_STREAK_N'])

function pacedCount(run: ForgeRun, perCycle: number[], unit: string, extra = ''): number {
  const [min, max] = run.template.counts as [number, number]
  const { active, usual, cycle, window } = pace(run, perCycle)
  const share = PACE_SHARE[run.band]
  const cap = UP_TO_MAX.has(run.template.type) ? max / PACE_SHARE.extreme : Infinity
  const count = clamp(Math.round(Math.min(usual ?? min, cap) * share), min, max)
  run.stages.push({
    label: 'Your pace',
    title: 'Check your usual pace',
    note: usual === null
      ? `You don't have 2 ${cycle}s with ${unit} in the last ${window}, so we start from the minimum (${min}).${extra}`
      : `Your usual ${cycle} is ${amount(Math.round(usual), unit)}, from the ones you played in the last ${window}.${usual > cap ? ` We only count up to ${cap} of those.` : ''} On ${run.band} it's ${Math.round(share * 100)}% of that, from ${min} to ${max}.${extra}`,
    visual: active.length
      ? askedBars(active, usual === null ? -1 : active.length >> 1, count, `${unit} per ${cycle}, lowest first`)
      : { kind: 'figures', props: { items: [{ label: 'Asks For', value: amount(count, unit), strong: true }] } },
  })
  return count
}

function countDraft(count: number): ForgeDraft {
  return { values: { count: count.toLocaleString() }, mission: { targetValue: count } }
}

export async function playCount(run: ForgeRun): Promise<ForgeDraft> {
  const played = (await attempts(run)).filter(({ score, play }) => score || play?.endType === 'completed')
  return countDraft(pacedCount(run, countPerCycle(run, played), 'maps', LATEST_ONLY))
}

async function pbsPerCycle(run: ForgeRun): Promise<number[]> {
  return countPerCycle(run, (await attempts(run)).filter(({ score }) => score))
}

export async function pbsPace(run: ForgeRun): Promise<number> {
  return pacedCount(run, await pbsPerCycle(run), 'PBs', LATEST_ONLY)
}

export async function usualPbs(run: ForgeRun): Promise<number> {
  return pace(run, await pbsPerCycle(run)).usual ?? 0
}

export async function newScores(run: ForgeRun): Promise<ForgeDraft> {
  return countDraft(await pbsPace(run))
}

export async function xpGoal(run: ForgeRun): Promise<ForgeDraft> {
  const perCycle = byCycle(await attempts(run), isWeekly(run)).map((cycle) => sum(cycle.map(({ score }) => score?.xpGained ?? 0)))
  const { usual, window } = pace(run, perCycle)
  const multiplier = bandMultiplier(run.template, run.band)
  const goal = Math.round(Math.max((usual ?? 0) * multiplier, MIN_XP_GOAL))
  run.stages.push({
    label: 'Your pace',
    title: 'Work out the XP goal',
    note: `The XP your plays give you on a normal day (last ${window}) with the band on top, and never less than ${MIN_XP_GOAL}.${LATEST_ONLY}`,
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'A Normal Day', value: `${Math.round(usual ?? 0).toLocaleString()} XP` },
          { label: 'Band', value: `${multiplier.toFixed(2)}x` },
          { label: 'Goal', value: `${goal.toLocaleString()} XP`, strong: true },
        ],
      },
    },
  })
  return { values: { xp: goal.toLocaleString() }, mission: { targetValue: goal } }
}

function longestRun(cycle: { play: PlayResponse }[]): number {
  let current = 0
  return Math.max(0, ...cycle.map(({ play }) => (current = play.endType === 'completed' ? current + 1 : 0)))
}

const dated = (plays: PlayResponse[]) => plays.map((play) => ({ date: play.endedAt, play }))

export async function noRestarts(run: ForgeRun): Promise<ForgeDraft> {
  const cycles = byCycle(dated(await recordedPlays(run)), isWeekly(run))
  return countDraft(pacedCount(run, cycles.map(longestRun), 'maps in a row'))
}

export async function playtime(run: ForgeRun): Promise<ForgeDraft> {
  const cycles = byCycle(dated(await recordedPlays(run)), isWeekly(run))
  const minutes = pacedCount(
    run,
    cycles.map((cycle) => sum(cycle.map(({ play }) => play.finishedTime ?? 0)) / 60),
    'minutes',
    ' Any attempt counts and it gets rounded to 5 minutes.',
  )
  return countDraft(roundTo(5, minutes))
}

export async function cuts115(run: ForgeRun): Promise<ForgeDraft> {
  const { profile, sources } = run
  const completed = (await recordedPlays(run)).filter((play) => play.endType === 'completed')
  const recent = completed.filter((play) => daysSince(play.endedAt) < RECORDED_DAYS).slice(0, CUT_SAMPLE)
  if (recent.length < MIN_CUT_PLAYS) stop('few-plays')
  const details = await Promise.all(recent.map((play) => sources.play(profile.userId, play.endedAt)))
  const perPlay = details
    .map(({ cuts }) => sum(cuts.filter((cut) => cut.points === BEST_CUT).map((cut) => cut.left + cut.right)))
    .sort((a, b) => a - b)
  const usual = perPlay[perPlay.length >> 1]
  const plays = pacedCount(run, countPerCycle(run, dated(completed)), 'completed plays')
  const count = Math.max(10, roundTo(10, usual * plays))
  run.stages.push({
    label: '115s',
    title: 'Count your 115s',
    note: `You hit around ${usual} 115s per completed play and we want ${amount(plays, 'plays')}, so ${count.toLocaleString()} after rounding. Here we only read your last ${CUT_SAMPLE}, the real one goes up to 20.`,
    visual: {
      kind: 'bars',
      props: { values: perPlay, highlightIndex: perPlay.length >> 1, caption: '115s in each of your last completed plays, lowest first' },
    },
  })
  return countDraft(count)
}
