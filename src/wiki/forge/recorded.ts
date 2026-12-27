import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MissionBand } from '@/types/api/missions'
import type { PlayNote, PlayResponse } from '@/types/api/plays'
import { mergeAttempts } from '@/utils/attempts'
import { formatChartDuration } from '@/utils/chartMetadata'
import { BEST_CUT, cutPoints } from '@/utils/cuts'
import { formatAccuracy } from '@/utils/formatters'
import { clamp } from '@/utils/math'
import { BANDS } from '@/wiki/missionSim'
import { ownScores, pickOne, stop, type ForgeDraft, type ForgeRun } from './stages'

const PB_PLAYS = 50
const MIN_NOTES = 60
const OPENING_NOTES = 10
const WORST_NOTES = 20
const LOWEST_CUT = 100
const HIGHEST_CUT = 114
const MIN_GROUP_NOTES = 15
const WEAKEST_GROUPS = 3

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

export async function minCut(run: ForgeRun): Promise<ForgeDraft> {
  const { band, template } = run
  const { map, notes } = await pickRecordedPb(run)
  const size = notes.length
  const closing = 10 * (1 + Math.floor(Math.random() * 3))
  const worst = worstStretch(notes)
  const [from, to, part] = {
    first: [0, OPENING_NOTES, `the first ${OPENING_NOTES} notes`],
    last: [size - closing, size, `the last ${closing} notes`],
    whole: [0, size, 'the whole map'],
    worst: [worst, worst + WORST_NOTES, `your worst ${WORST_NOTES} notes in a row`],
  }[template.section as NonNullable<typeof template.section>] as [number, number, string]
  const cuts = notes.slice(from, to).map(cutPoints).sort((a, b) => a - b)
  const index = BANDS.indexOf(band)
  const cut = clamp(cuts[index], LOWEST_CUT, HIGHEST_CUT)
  const others = template.section === 'worst'
    ? ' The real one finds the worst part from the plays of up to 100 players, here we only use yours.'
    : ''
  run.stages.push({
    label: 'Cuts',
    title: 'Read your lowest cuts',
    note: `Your lowest cuts on ${part}. On easy you can't go under the lowest one, on medium the 2nd lowest, hard the 3rd and extreme the 4th (always from ${LOWEST_CUT} to ${HIGHEST_CUT}).${others}`,
    visual: {
      kind: 'bars',
      props: {
        values: cuts.slice(0, OPENING_NOTES),
        highlightIndex: index,
        markerValue: cut,
        markerLabel: `asks for ${cut}`,
        caption: `your lowest cuts on ${part}`,
      },
    },
  })
  const timeAt = (note: PlayNote) => formatChartDuration(note.time) ?? '0:00'
  return {
    map,
    values: { cut: String(cut), notes: String(to - from), from: timeAt(notes[from]), to: timeAt(notes[to - 1]) },
  }
}

const FLOOR_SHARE: Record<MissionBand, number> = { easy: 0.6, medium: 0.4, hard: 0.25, extreme: 0.1 }

export async function accFloor(run: ForgeRun): Promise<ForgeDraft> {
  const { map, accuracy } = await pickRecordedPb(run)
  const share = FLOOR_SHARE[run.band]
  const floor = accuracy - share * (1 - accuracy)
  run.stages.push({
    label: 'Target',
    title: 'Set the lowest accuracy',
    note: `On ${run.band} you can be ${Math.round(share * 100)}% further from 100% than your PB was, and it counts for the whole map.`,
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
    values: { half: onFirst ? 'first half' : 'second half', average: fmtCut(justAbove(onFirst ? first : second)) },
  }
}

export async function trailingPb(run: ForgeRun): Promise<ForgeDraft> {
  const { map, play, accuracy, notes } = await pickRecordedPb(run)
  const { timeline } = await run.sources.play(run.profile.userId, play.endedAt)
  const halftime = notes[(notes.length - 1) >> 1].time ?? 0
  const halfway = timeline?.points.filter((point) => point.second <= halftime && point.accuracy !== undefined).pop()?.accuracy
  if (halfway === undefined) stop('unusable-pb')
  run.stages.push({
    label: 'Halftime',
    title: 'Check your PB at halftime',
    note: `You had ${formatAccuracy(halfway)} with half of the notes hit. Be under that at the same point and still beat your PB.`,
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'Your PB', value: formatAccuracy(accuracy) },
          { label: 'At Halftime', value: formatAccuracy(halfway), strong: true },
        ],
      },
    },
  })
  return { map, values: { acc: formatAccuracy(halfway) } }
}

const isUp = ({ direction }: PlayNote) => [0, 4, 5].includes(direction)
const isDown = ({ direction }: PlayNote) => [1, 6, 7].includes(direction)

const NOTE_GROUPS: [name: string, covers: (note: PlayNote) => boolean][] = [
  ['left hand', ({ hand }) => hand === 0],
  ['right hand', ({ hand }) => hand === 1],
  ['top row', ({ y }) => y === 2],
  ['middle row', ({ y }) => y === 1],
  ['bottom row', ({ y }) => y === 0],
  ['outer lane', ({ x }) => x === 0 || x === 3],
  ['inner lane', ({ x }) => x === 1 || x === 2],
  ['upcut', isUp],
  ['downcut', isDown],
  ['sideways', ({ direction }) => direction === 2 || direction === 3],
  ['dot', ({ direction }) => direction === 8],
  ['inverted', (note) => (note.y === 0 && isUp(note)) || (note.y === 2 && isDown(note))],
]

const GROUP_SHARE: Record<MissionBand, number> = { easy: 0, medium: 0.03, hard: 0.06, extreme: 0.1 }

export async function noteGroup(run: ForgeRun): Promise<ForgeDraft> {
  const { map, notes } = await pickRecordedPb(run)
  const groups = NOTE_GROUPS
    .map(([name, covers]) => ({ name, notes: notes.filter(covers) }))
    .filter((group) => group.notes.length >= MIN_GROUP_NOTES)
    .map((group) => ({ name: group.name, average: averageCut(group.notes) }))
    .sort((a, b) => a.average - b.average)
  const group = pickOne(groups.slice(0, WEAKEST_GROUPS))
  const share = GROUP_SHARE[run.band]
  const average = justAbove(group.average + share * (BEST_CUT - group.average))
  run.stages.push({
    label: 'Notes',
    title: 'Find your weak spot',
    note: `Your PB by hand, row, lane and direction. You get one of your ${WEAKEST_GROUPS} worst, and ${run.band === 'easy' ? 'on easy you just have to beat that average.' : `on ${run.band} you have to get ${Math.round(share * 100)}% closer to 115.`}`,
    visual: {
      kind: 'bars',
      props: {
        values: groups.map((entry) => entry.average),
        highlightIndex: groups.indexOf(group),
        decimals: 1,
        markerValue: average,
        markerLabel: `asks for ${fmtCut(average)}`,
        caption: `average cut of each kind of note, worst first (the highlighted one is ${group.name})`,
      },
    },
  })
  return {
    map,
    values: { group: group.name, pbAverage: fmtCut(group.average), average: fmtCut(average) },
  }
}
