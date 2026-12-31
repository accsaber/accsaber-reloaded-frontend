import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MissionBand } from '@/types/api/missions'
import type { PlayNote, PlayResponse } from '@/types/api/plays'
import { mergeAttempts } from '@/utils/attempts'
import { formatSongTime } from '@/utils/chartMetadata'
import { BEST_CUT, cutPoints } from '@/utils/cuts'
import { formatAccuracy, formatOrdinal } from '@/utils/formatters'
import { clamp } from '@/utils/math'
import { askedBars, ownScores, pickOne, stop, type ForgeDraft, type ForgeRun } from './stages'
import type { MissionTemplate } from './templates'

const PB_PLAYS = 50
const MIN_NOTES = 60
const OPENING_NOTES = 10
const WORST_NOTES = 20
const LOWEST_CUT = 100
const HIGHEST_CUT = 114
const MIN_PATTERN_NOTES = 15
const WEAKEST_PATTERNS = 3

interface RecordedPb {
  map: PublicMapDifficultyResponse
  play: PlayResponse
  accuracy: number
  notes: PlayNote[]
}

async function pickRecordedPb(run: ForgeRun): Promise<RecordedPb> {
  const { profile, category, sources } = run
  const [scores, plays] = await Promise.all([ownScores(run), sources.plays(profile.userId)])
  const maps = new Map(scores.map((score) => [score.id, score.map]))
  const recorded = mergeAttempts(scores, plays)
    .flatMap(({ score, play }) => {
      const map = score && maps.get(score.id)
      return map && play?.endType === 'completed' ? [{ map, play }] : []
    })
    .slice(0, PB_PLAYS)
  if (!recorded.length) stop('no-recorded-pb')
  const { map, play } = pickOne(recorded)
  const notes = await sources.notes(profile.userId, play.endedAt)
  run.stages.push({
    label: 'Map',
    title: 'Pick one of your PBs',
    note: `The AccSaber plugin (PC) saves every cut you make, so it has to be a PB you did with it. Any of your last ${recorded.length} in ${category.categoryName}.`,
    visual: { kind: 'maps', props: { total: recorded.length, sample: recorded.map((pb) => pb.map), picked: map } },
  })
  return play.accuracy === undefined || notes.length < MIN_NOTES
    ? stop('unusable-pb')
    : { map, play, accuracy: play.accuracy, notes }
}

const fmtCut = (average: number) => average.toFixed(2)
const averageCut = (notes: PlayNote[]) => notes.reduce((total, note) => total + cutPoints(note), 0) / notes.length
const justAbove = (average: number) => Math.round((average + 0.01) * 100) / 100

function worstStretch(notes: PlayNote[]): number {
  const totals = notes.slice(0, -WORST_NOTES + 1).map((_, from) => averageCut(notes.slice(from, from + WORST_NOTES)))
  return totals.indexOf(Math.min(...totals))
}

type Section = NonNullable<MissionTemplate['section']>

const LOWEST_CUTS: Record<Section, Record<MissionBand, number>> = {
  first: { easy: 1, medium: 2, hard: 3, extreme: 4 },
  last: { easy: 1, medium: 2, hard: 4, extreme: 5 },
  whole: { easy: 2, medium: 3, hard: 4, extreme: 6 },
  worst: { easy: 1, medium: 2, hard: 3, extreme: 4 },
}

export async function minCut(run: ForgeRun): Promise<ForgeDraft> {
  const { band, template } = run
  const section = template.section as Section
  const { map, notes } = await pickRecordedPb(run)
  const size = notes.length
  const closing = 10 * (1 + Math.floor(Math.random() * 3))
  const worst = worstStretch(notes)
  const [from, to, part] = {
    first: [0, OPENING_NOTES, `the first ${OPENING_NOTES} notes`],
    last: [size - closing, size, `the last ${closing} notes`],
    whole: [0, size, 'the whole map'],
    worst: [worst, worst + WORST_NOTES, `your worst ${WORST_NOTES} notes in a row`],
  }[section] as [number, number, string]
  const cuts = notes.slice(from, to).map(cutPoints).sort((a, b) => a - b)
  const lowest = LOWEST_CUTS[section]
  const index = lowest[band] - 1
  const cut = clamp(cuts[index], LOWEST_CUT, HIGHEST_CUT)
  const others = section === 'worst'
    ? ' The real one finds the worst part from the plays of up to 100 players, here we only use yours.'
    : ''
  run.stages.push({
    label: 'Cuts',
    title: 'Read your lowest cuts',
    note: `Your lowest cuts on ${part}. On easy you can't go under the ${lowest.easy === 1 ? '' : `${formatOrdinal(lowest.easy)} `}lowest one, on medium the ${formatOrdinal(lowest.medium)}, hard the ${formatOrdinal(lowest.hard)} and extreme the ${formatOrdinal(lowest.extreme)} (always from ${LOWEST_CUT} to ${HIGHEST_CUT}).${others}`,
    visual: askedBars(cuts.slice(0, OPENING_NOTES), index, cut, `your lowest cuts on ${part}`),
  })
  return {
    map,
    values: { cut: String(cut), notes: String(to - from), from: formatSongTime(notes[from].time), to: formatSongTime(notes[to - 1].time) },
  }
}

const FLOOR_SHARE: Record<MissionBand, number> = { easy: 0.12, medium: 0.05, hard: 0, extreme: -0.08 }

function floorRule(band: MissionBand): string {
  const percent = `${Math.round(Math.abs(FLOOR_SHARE[band]) * 100)}%`
  if (band === 'hard') return "On hard you can't go under the accuracy of your PB, and it counts for the whole map."
  return band === 'extreme'
    ? `On extreme it's ${percent} closer to 100% than your PB, so you have to beat it and stay over that the whole map.`
    : `On ${band} you can be ${percent} further from 100% than your PB was, and it counts for the whole map.`
}

export async function accFloor(run: ForgeRun): Promise<ForgeDraft> {
  const { map, accuracy } = await pickRecordedPb(run)
  const floor = accuracy - FLOOR_SHARE[run.band] * (1 - accuracy)
  run.stages.push({
    label: 'Target',
    title: 'Set the lowest accuracy',
    note: floorRule(run.band),
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'Your PB', value: formatAccuracy(accuracy) },
          { label: 'Never Under', value: formatAccuracy(floor), strong: true },
        ],
      },
    },
  })
  return { map, values: { acc: formatAccuracy(floor) } }
}

export async function halfPb(run: ForgeRun): Promise<ForgeDraft> {
  const { map, notes } = await pickRecordedPb(run)
  const middle = notes.length >> 1
  const first = averageCut(notes.slice(0, middle))
  const second = averageCut(notes.slice(middle))
  const wantsWeaker = run.band === 'easy' || run.band === 'medium'
  const onFirst = first < second === wantsWeaker
  run.stages.push({
    label: 'Halves',
    title: 'Compare both halves',
    note: 'Easy and medium go for your worse half, hard and extreme for the better one. The other half can go however it goes.',
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'First Half', value: fmtCut(first), strong: onFirst },
          { label: 'Second Half', value: fmtCut(second), strong: !onFirst },
        ],
      },
    },
  })
  return {
    map,
    values: { half: onFirst ? 'first half' : 'second half' },
    mission: {
      noteTarget: {
        from: onFirst ? 0 : middle,
        to: onFirst ? middle : notes.length,
        average: justAbove(onFirst ? first : second),
      },
    },
  }
}

export async function trailingPb(run: ForgeRun): Promise<ForgeDraft> {
  const { map, play, accuracy, notes } = await pickRecordedPb(run)
  const { timeline } = await run.sources.play(run.profile.userId, play.endedAt)
  const halftime = notes[(notes.length - 1) >> 1].time ?? 0
  const halfway = timeline?.points.filter((point) => point.second <= halftime && point.accuracy !== undefined).pop()?.accuracy
  if (halfway === undefined) stop('unusable-pb')
  if (halfway >= accuracy) stop('pb-ahead-at-halftime')
  run.stages.push({
    label: 'Halftime',
    title: 'Check your PB at halftime',
    note: `You finished with ${formatAccuracy(accuracy)} and had ${formatAccuracy(halfway)} with half of the notes hit. Be under ${formatAccuracy(accuracy)} at that point and still beat it. We only use PBs that were under it at halftime too.`,
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'At Halftime', value: formatAccuracy(halfway) },
          { label: 'Your PB', value: formatAccuracy(accuracy), strong: true },
        ],
      },
    },
  })
  return { map, mission: { targetAcc: accuracy * 100 } }
}

const laneFromOutside = ({ hand, x }: PlayNote) => (hand === 0 ? x : 3 - x)
const isInnerLane = (note: PlayNote) => laneFromOutside(note) === 1
const cutsToward = ({ hand, direction }: PlayNote) => (hand === 0 ? [3, 5, 7] : [2, 4, 6]).includes(direction)
const cutsAway = ({ hand, direction }: PlayNote) => (hand === 0 ? [2, 4, 6] : [3, 5, 7]).includes(direction)

const swingOf = ({ hand, beat }: PlayNote) => `${hand}:${beat}`
const hasGap = ([first, last]: PlayNote[]) => Math.max(Math.abs(first.x - last.x), Math.abs(first.y - last.y)) > 1

const PATTERNS: [name: string, covers: (note: PlayNote, swing: PlayNote[]) => boolean][] = [
  ['outer lane notes', ({ x }) => x === 0 || x === 3],
  ['inner crossovers', (note) => laneFromOutside(note) === 2],
  ['outer crossovers', (note) => laneFromOutside(note) === 3],
  ['inner lane notes that cut toward your other hand', (note) => isInnerLane(note) && cutsToward(note)],
  ['inner lane notes that cut away from your other hand', (note) => isInnerLane(note) && cutsAway(note)],
  ['face notes', ({ x, y }) => y === 1 && (x === 1 || x === 2)],
  ['diagonals', ({ direction }) => direction >= 4 && direction <= 7],
  ['horizontals', ({ direction }) => direction === 2 || direction === 3],
  ['bottom row upcuts', ({ y, direction }) => y === 0 && [0, 4, 5].includes(direction)],
  ['stacks', (_, swing) => swing.length === 2 && !hasGap(swing)],
  ['towers', (_, swing) => swing.length > 2],
  ['windows', (_, swing) => swing.length === 2 && hasGap(swing)],
]

const PATTERN_SHARE: Record<MissionBand, number> = { easy: 0, medium: 0.03, hard: 0.06, extreme: 0.1 }

export async function weakSpot(run: ForgeRun): Promise<ForgeDraft> {
  const { map, notes } = await pickRecordedPb(run)
  const usual = averageCut(notes)
  const swings = new Map<string, PlayNote[]>()
  for (const note of notes) swings.set(swingOf(note), [...(swings.get(swingOf(note)) ?? []), note])
  const weak = PATTERNS
    .map(([name, covers]) => ({ name, notes: [...swings.values()].flatMap((swing) => swing.filter((note) => covers(note, swing))) }))
    .filter((pattern) => pattern.notes.length >= MIN_PATTERN_NOTES)
    .map((pattern) => ({ name: pattern.name, average: averageCut(pattern.notes) }))
    .filter((pattern) => pattern.average < usual)
    .sort((a, b) => a.average - b.average)
  if (!weak.length) stop('no-weak-spot')
  const pattern = pickOne(weak.slice(0, WEAKEST_PATTERNS))
  const share = PATTERN_SHARE[run.band]
  const average = justAbove(pattern.average + share * (BEST_CUT - pattern.average))
  run.stages.push({
    label: 'Patterns',
    title: 'Find your weak spot',
    note: `The patterns that went worse than the rest of your PB. You get one of the ${WEAKEST_PATTERNS} worst, and ${run.band === 'easy' ? 'on easy you just have to beat that average.' : `on ${run.band} you have to get ${Math.round(share * 100)}% closer to 115.`} The real one also skips what's hard for everyone.`,
    visual: {
      kind: 'bars',
      props: {
        values: weak.map((entry) => entry.average),
        highlightIndex: weak.indexOf(pattern),
        decimals: 1,
        markerValue: average,
        markerLabel: `asks for ${fmtCut(average)}`,
        caption: `average cut on each, worst first (you got ${pattern.name})`,
      },
    },
  })
  return {
    map,
    values: { pattern: pattern.name, average: fmtCut(average) },
    mission: { noteTarget: { from: 0, to: notes.length, average, pbAverage: pattern.average } },
  }
}
