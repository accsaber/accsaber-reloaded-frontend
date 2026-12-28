import type { MissionBand } from '@/types/api/missions'
import type { ScoreResponse } from '@/types/api/users'
import { formatAccuracy, formatOrdinal } from '@/utils/formatters'
import {
  accuracyBeforeGain,
  activeCycles,
  comebackBand,
  daysSince,
  MIN_CYCLES_BACK,
  reachedIndex,
  WEEKS_BACK,
} from '@/wiki/missionSim'
import { attempts, pbsPace } from './counts'
import { askedBars, bandRoll, fmtAp, ownScores, pickOne, stop, type ForgeDraft, type ForgeRun } from './stages'
import { WEEK_DAYS, type OwnScore } from './sources'

const BEST_SCORES = 100
const OLD_SCORES = 30
const MIN_SCORES = 5
const RECENT_PBS = 50
const COMEBACK_DAYS = 365
const MIN_ACC_STEP = 0.0005
const BARS = 40

async function bestOlderThan(run: ForgeRun, days: number): Promise<OwnScore[]> {
  return (await ownScores(run)).filter((score) => daysSince(score.timeSet) >= days).slice(0, BEST_SCORES)
}

const STALE_DEPTH: Record<MissionBand, number> = { easy: 0.8, medium: 0.6, hard: 0.4, extreme: 0.2 }

export async function stalePb(run: ForgeRun): Promise<ForgeDraft> {
  const { template, category, band } = run
  const minDays = template.days as number
  const best = await bestOlderThan(run, 0)
  const oldest = best.map((score) => daysSince(score.timeSet)).sort((a, b) => b - a).slice(0, OLD_SCORES)
  const days = Math.max(minDays, ...oldest.slice(-1))
  const stale = best.filter((score) => daysSince(score.timeSet) >= days)
  if (stale.length < MIN_SCORES) stop('few-old-scores')
  const anchor = Math.min(stale.length - 1, Math.round(stale.length * STALE_DEPTH[band]))
  const threshold = Math.floor(stale[anchor].ap)
  run.stages.push({
    label: 'Old PBs',
    title: 'Look at your old PBs',
    note: `From your best ${best.length} PBs in ${category.categoryName} we take the ${oldest.length} oldest, and the newest of those decides how old they have to be (never under ${minDays} days). For you it's ${days}+ days. On ${band} you need your ${formatOrdinal(anchor + 1)} best one that old, ${fmtAp(threshold)}.`,
    visual: {
      kind: 'bars',
      props: {
        values: stale.map((score) => Math.floor(score.ap)).slice(0, Math.max(BARS, anchor + 1)),
        highlightIndex: anchor,
        caption: `your PBs that are ${days}+ days old, best first`,
      },
    },
  })
  const count = Math.min(await pbsPace(run), anchor + 1)
  return {
    values: { count: String(count), threshold: threshold.toLocaleString(), days: String(days) },
    mission: { targetValue: count },
  }
}

const NEAR_SHARE: Record<MissionBand, number> = { easy: 0.25, medium: 0.15, hard: 0.1, extreme: 0.07 }

export async function nearPb(run: ForgeRun): Promise<ForgeDraft> {
  const days = run.template.days as number
  const best = await bestOlderThan(run, days)
  if (!best.length) stop('few-old-scores')
  const pb = pickOne(best)
  const share = NEAR_SHARE[run.band]
  const target = pb.accuracy - Math.max(MIN_ACC_STEP, share * (1 - pb.accuracy))
  run.stages.push(
    {
      label: 'Map',
      title: 'Pick one of your PBs',
      note: `Any of your best ${best.length} PBs from over ${days} days ago.`,
      visual: { kind: 'maps', props: { total: best.length, sample: best.map((score) => score.map), picked: pb.map } },
    },
    {
      label: 'Target',
      title: 'Get close to it',
      note: `You don't even have to beat it. On ${run.band} you can end up ${Math.round(share * 100)}% further from 100% than your PB was.`,
      visual: {
        kind: 'figures',
        props: {
          items: [
            { label: 'Your PB', value: formatAccuracy(pb.accuracy) },
            { label: 'Target', value: formatAccuracy(target), strong: true },
          ],
        },
      },
    },
  )
  return { map: pb.map, values: { acc: formatAccuracy(target) } }
}

const NEW_TOPS_SHARE: Record<MissionBand, number> = { easy: 0.75, medium: 0.55, hard: 0.3, extreme: 0.05 }
const SPOTS = [
  ...Array.from({ length: 10 }, (_, i) => 1 + i),
  ...Array.from({ length: 18 }, (_, i) => 15 + i * 5),
  ...Array.from({ length: 16 }, (_, i) => 125 + i * 25),
]

export async function newTopPlay(run: ForgeRun): Promise<ForgeDraft> {
  const { band, category } = run
  const weeks = activeCycles(await attempts(run), ({ date }) => date, WEEK_DAYS, WEEKS_BACK)
  if (weeks.length < MIN_CYCLES_BACK) stop('few-active-weeks')
  const index = reachedIndex(NEW_TOPS_SHARE[band], weeks.length)
  const newTopsPerWeek = (spot: number) =>
    weeks.map((week) => week.filter(({ score }) => score && score.rankWhenSet <= spot).length).sort((a, b) => b - a)
  const rank = SPOTS.find((spot) => newTopsPerWeek(spot)[index]) ?? stop('no-usual-spot')
  const perWeek = newTopsPerWeek(rank)
  const count = perWeek[index]
  run.stages.push({
    label: 'Spots',
    title: 'Look at your spots on maps',
    note: `Where your new PBs got on the leaderboards each week, from the last ${WEEKS_BACK} (you played ${category.categoryName} in ${weeks.length} of them). On ${band} you get the best spot you'd reach in ${Math.round(NEW_TOPS_SHARE[band] * 100)}% of those weeks, a top ${rank}. This is an estimate, here we can't see if you were already in that top ${rank} before.`,
    visual: askedBars(perWeek, index, count, `new top ${rank} PBs on each week, best first`),
  })
  return { values: { rank: String(rank), count: String(count) }, mission: { targetValue: count } }
}

export function previousAccuracy({ supersedesReason, complexity, accuracy, xpGained }: ScoreResponse): number | null {
  return supersedesReason === 'Score improved' && complexity !== null && xpGained != null
    ? accuracyBeforeGain(accuracy, complexity, xpGained)
    : null
}

const GAIN_DEPTH: Record<MissionBand, number> = { easy: 0.25, medium: 0.5, hard: 0.75, extreme: 0.9 }

export async function pbAccGain(run: ForgeRun): Promise<ForgeDraft> {
  const gains = (await ownScores(run))
    .flatMap((score) => {
      const before = previousAccuracy(score)
      return before === null ? [] : [{ timeSet: score.timeSet, gain: score.accuracy - before }]
    })
    .sort((a, b) => b.timeSet.localeCompare(a.timeSet))
    .slice(0, RECENT_PBS)
    .map(({ gain }) => gain)
    .sort((a, b) => a - b)
  if (gains.length < MIN_SCORES) stop('few-improvements')
  const index = Math.floor(gains.length * GAIN_DEPTH[run.band])
  const target = Math.max(MIN_ACC_STEP, gains[index])
  run.stages.push({
    label: 'Improvements',
    title: 'Look at your last improvements',
    note: `How much accuracy you gained on your last ${gains.length} improvements in ${run.category.categoryName}. On ${run.band} you need at least the highlighted one.`,
    visual: {
      kind: 'bars',
      props: {
        values: gains.map((gain) => gain * 100),
        highlightIndex: index,
        decimals: 2,
        caption: 'accuracy gained (%) each time, smallest first',
      },
    },
  })
  return { values: { acc: formatAccuracy(target) } }
}

export async function comeback(run: ForgeRun): Promise<ForgeDraft> {
  const { category } = run
  const old = (await ownScores(run)).filter((score) => daysSince(score.timeSet) >= COMEBACK_DAYS)
  if (!old.length) stop('few-old-scores')
  const chosen = pickOne(old)
  const band = comebackBand(category.rawApForOneGain)
  run.stages.push(
    {
      label: 'Map',
      title: 'Dust off an old PB',
      note: `Any of your ${old.length} PBs from over a year ago. This one is ${formatAccuracy(chosen.accuracy)} from ${new Date(chosen.timeSet).toLocaleDateString()} and anything over it counts.`,
      visual: { kind: 'maps', props: { total: old.length, sample: old.map((score) => score.map), picked: chosen.map } },
    },
    {
      label: 'New band',
      title: 'Change the band',
      note: `This one ignores the band from before and only uses it for the reward. Easy if you need under 600 AP to raise your total by 1, medium under 950 and hard from there (you need ${fmtAp(category.rawApForOneGain)} in ${category.categoryName}).`,
      visual: bandRoll(band, `for ${fmtAp(category.rawApForOneGain)}`),
    },
  )
  return { band, map: chosen.map }
}
