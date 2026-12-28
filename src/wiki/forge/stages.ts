import type MissionCard from '@/components/domain/MissionCard.vue'
import type { PublicMapDifficultyResponse } from '@/types/api/maps'
import type { MissionBand, MissionResponse } from '@/types/api/missions'
import type ForgeBars from '@/wiki/components/forge/ForgeBars.vue'
import type ForgeBoard from '@/wiki/components/forge/ForgeBoard.vue'
import type ForgeChain from '@/wiki/components/forge/ForgeChain.vue'
import type ForgeFigures from '@/wiki/components/forge/ForgeFigures.vue'
import type ForgeMapPool from '@/wiki/components/forge/ForgeMapPool.vue'
import type ForgeRoll from '@/wiki/components/forge/ForgeRoll.vue'
import type ForgeWindow from '@/wiki/components/forge/ForgeWindow.vue'
import { BAND_WEIGHTS, BANDS, type CategorySkill } from '@/wiki/missionSim'
import type { ForgeSources, OwnScore } from './sources'
import type { MissionTemplate } from './templates'

export interface ForgeCategory extends CategorySkill {
  categoryId: string
  ranking: number
}

export interface ForgeProfile {
  name: string
  real: boolean
  userId: string
  overall: ForgeCategory
  categories: ForgeCategory[]
}

interface ForgeVisuals {
  bars: InstanceType<typeof ForgeBars>['$props']
  board: InstanceType<typeof ForgeBoard>['$props']
  chain: InstanceType<typeof ForgeChain>['$props']
  figures: InstanceType<typeof ForgeFigures>['$props']
  maps: InstanceType<typeof ForgeMapPool>['$props']
  mission: InstanceType<typeof MissionCard>['$props']
  roll: InstanceType<typeof ForgeRoll>['$props']
  window: InstanceType<typeof ForgeWindow>['$props']
}

export type ForgeVisualKind = keyof ForgeVisuals

export type ForgeVisual = {
  [Kind in ForgeVisualKind]: { kind: Kind; props: ForgeVisuals[Kind] }
}[ForgeVisualKind]

export interface ForgeStage {
  label: string
  title: string
  note: string
  visual: ForgeVisual
}

export interface ForgeRun {
  profile: ForgeProfile
  template: MissionTemplate
  category: ForgeCategory
  band: MissionBand
  forced: boolean
  sources: ForgeSources
  stages: ForgeStage[]
}

export interface ForgeDraft {
  band?: MissionBand
  boost?: { label: string; value: number; note: string }
  map?: PublicMapDifficultyResponse
  player?: { id: string; name: string }
  values?: Record<string, string>
  mission?: Partial<MissionResponse>
}

export const FAILURES = {
  'no-eligible-map': 'no map fit the complexity range',
  'low-record': 'every map it tried had a world record way below your level',
  'no-snipe': 'nobody was left to snipe after the filters',
  'below-pb': 'the target was under a score you already have',
  'too-small': 'the target was too small to bother with',
  'no-streaks': "there aren't enough 115 streaks in the category",
  'no-streaks-here': "there aren't enough 115 streaks on maps that hard",
  'few-old-scores': "there aren't enough scores that old in the category",
  'few-improvements': "there aren't enough improved PBs in the category",
  'few-active-cycles': 'it needs PBs in 3 of the last 12 weeks (or 3 of the last 30 days on the daily)',
  'few-active-weeks': 'it needs plays in 3 of the last 12 weeks',
  'no-usual-spot': "they don't get into the top 500 of a map often enough",
  'nobody-to-pass': "there's nobody they usually snipe who's also ahead on 6 or more maps",
  'no-clan': 'this player has no clan',
  'nobody-passed': 'nobody with a similar skill sniped them this week on the maps we checked',
  'no-map-of-the-day': "there's no map of the day right now",
  'nothing-played': 'nobody played the category this week',
  'no-plays': 'it needs plays recorded by the AccSaber plugin (PC) and this player has none from the last 2 weeks',
  'few-plays': 'it needs 3 finished plays recorded by the AccSaber plugin (PC) in the last 2 weeks',
  'no-recorded-pb': 'it needs a PB recorded by the AccSaber plugin (PC) and this player has none in the category',
  'unusable-pb': 'the PB it picked is too short or missing notes',
  'pb-ahead-at-halftime': 'the PB it picked had the same accuracy or more at halftime',
  'no-weak-spot': 'no pattern on the PB it picked was worse than the rest of the map',
} as const

export type ForgeFailure = keyof typeof FAILURES

export class ForgeStop extends Error {
  constructor(readonly reason: ForgeFailure) {
    super(reason)
  }
}

export function stop(reason: ForgeFailure): never {
  throw new ForgeStop(reason)
}

export function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function ownScores({ profile, category, sources }: ForgeRun): Promise<OwnScore[]> {
  return sources.scores(profile.userId, category.categoryId)
}

export function fmtAp(value: number): string {
  return `${Math.round(value).toLocaleString()} AP`
}

export function askedBars(values: number[], highlightIndex: number, asked: number, caption: string): ForgeVisual {
  return { kind: 'bars', props: { values, highlightIndex, markerValue: asked, markerLabel: `asks for ${asked}`, caption } }
}

export function bandRoll(band: MissionBand, caption: string): ForgeVisual {
  return {
    kind: 'roll',
    props: {
      segments: BANDS.map((key) => ({ key, label: key, weight: BAND_WEIGHTS[key], active: key === band })),
      caption,
    },
  }
}
