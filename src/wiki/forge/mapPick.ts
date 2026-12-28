import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import { formatAccuracy } from '@/utils/formatters'
import {
  accuracyForNormalized,
  ANCHOR_FRACTION,
  complexityRange,
  liftedThreshold,
  MAP_WR_FLOOR,
  NORM_AP_MAX,
  NORM_AP_MIN,
  SNIPE_BAND_FRACTION,
  topApCeiling,
} from '@/wiki/missionSim'
import { fmtAp, pickOne, stop, type ForgeFailure, type ForgeRun, type ForgeStage } from './stages'

export const MAP_TRIES = 6

interface Built<T> {
  stages: ForgeStage[]
  result: T
}

export const threshold = ({ category, profile }: ForgeRun) => liftedThreshold(category, profile.categories)
export const complexityOf = (map: PublicMapDifficultyResponse) => map.complexity ?? 0
export const recordOn = (map: PublicMapDifficultyResponse) => map.statistics?.maxAp ?? 0

export function recordTooLow({ category, band }: ForgeRun, map: PublicMapDifficultyResponse): boolean {
  const record = recordOn(map)
  return record > 0 && record < category.topAp * MAP_WR_FLOOR[band]
}

export function anchorStage(run: ForgeRun, anchor: number, snipe: boolean): ForgeStage {
  const { category, band } = run
  const lift = threshold(run)
  const ceiling = topApCeiling(band, category.topAp, category.skillLevel)
  const lifted = lift.fromCategory
    ? ` You're way stronger in ${lift.fromCategory} so it goes up to ${fmtAp(lift.threshold)}, or a category you barely play would give you free missions.`
    : ''
  const aim = snipe
    ? ` Snipes on ${band} use ${Math.round(SNIPE_BAND_FRACTION[band] * 1000) / 10}% of it, as there's a real score to beat.`
    : ceiling === null
      ? ''
      : ` Your best play is ${fmtAp(category.topAp)}, so ${band} can go up to ${fmtAp(ceiling)} and we start ${Math.round(ANCHOR_FRACTION[band] * 100)}% of the way there.`
  return {
    label: 'Starting point',
    title: 'Find your starting point',
    note: `The AP you need to raise your ${category.categoryName} total by 1 (${fmtAp(category.rawApForOneGain)} for you).${lifted}${aim}`,
    visual: {
      kind: 'figures',
      props: {
        items: [
          { label: 'AP for +1', value: Math.round(category.rawApForOneGain).toLocaleString() },
          ...(lift.fromCategory ? [{ label: `Raised From ${lift.fromCategory}`, value: Math.round(lift.threshold).toLocaleString() }] : []),
          ...(snipe || ceiling === null ? [] : [{ label: 'Ceiling for This Band', value: Math.round(ceiling).toLocaleString() }]),
          { label: 'Starting Point', value: fmtAp(anchor), strong: true },
        ],
      },
    },
  }
}

export async function eligibleMaps(run: ForgeRun, anchor: number): Promise<PublicMapDifficultyResponse[]> {
  const { category, sources, stages } = run
  const pool = await sources.pool(category.categoryId)
  const range = complexityRange(anchor)
  const maps = range
    ? pool.filter((map) => complexityOf(map) >= range.min && complexityOf(map) <= range.max)
    : []
  if (range && maps.length === pool.length) return maps
  const complexities = pool.map(complexityOf)
  const [lowest, highest] = [Math.min(...complexities), Math.max(...complexities)]
  const easiest = formatAccuracy(accuracyForNormalized(NORM_AP_MIN))
  const hardest = formatAccuracy(accuracyForNormalized(NORM_AP_MAX))
  stages.push({
    label: 'Range',
    title: 'Mark the complexity range',
    note: maps.length
      ? `Only maps where you need between ${easiest} and ${hardest} accuracy to get ${fmtAp(anchor)}. That's ${maps.length} of the ${pool.length} ranked ones in ${category.categoryName}.`
      : `We need maps where ${fmtAp(anchor)} takes between ${easiest} and ${hardest} accuracy, and there's none in ${category.categoryName}. Happens a lot on new accounts, it fixes itself as you get more PBs.`,
    visual: {
      kind: 'window',
      props: {
        min: lowest - 0.5,
        max: highest + 0.5,
        windowMin: range?.min ?? 0,
        windowMax: range?.max ?? 0,
        empty: !maps.length,
        axisLabel: 'Map complexity',
      },
    },
  })
  if (!maps.length) stop('no-eligible-map')
  return maps
}

function mapStage(maps: PublicMapDifficultyResponse[], picked: PublicMapDifficultyResponse | null, thrownOut: number): ForgeStage {
  const skipped = thrownOut
    ? ` ${picked ? `We skipped ${thrownOut} before this one.` : `We tried ${thrownOut} and none worked.`}`
    : ''
  return {
    label: 'Map',
    title: 'Pick a map',
    note: `Any of these ${maps.length}, and if the target makes no sense for you on it we try another.${skipped}`,
    visual: { kind: 'maps', props: { total: maps.length, sample: maps, picked } },
  }
}

export async function onSomeMap<T>(
  run: ForgeRun,
  maps: PublicMapDifficultyResponse[],
  tries: number,
  build: (map: PublicMapDifficultyResponse) => Promise<Built<T> | ForgeFailure>,
): Promise<T> {
  let reason: ForgeFailure = 'no-eligible-map'
  for (let thrownOut = 0; thrownOut < tries; thrownOut++) {
    const map = pickOne(maps)
    const built = await build(map)
    if (typeof built === 'string') {
      reason = built
      continue
    }
    run.stages.push(mapStage(maps, map, thrownOut), ...built.stages)
    return built.result
  }
  run.stages.push(mapStage(maps, null, tries))
  return stop(reason)
}
