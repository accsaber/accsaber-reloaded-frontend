import type { MissionBand } from '@/types/api/missions'
import { CURVE_SCALE, CURVE_SHIFT, improvementXp, interpolatePoints, normalizedAp } from '@/wiki/apCurve'
import type { MissionTemplate } from '@/wiki/forge/templates'
import { DAY_MS, HOUR_MS } from '@/utils/constants'
import { daysSince } from '@/utils/formatters'
import { clamp, clamp01, mod } from '@/utils/math'

export const BANDS: MissionBand[] = ['easy', 'medium', 'hard', 'extreme']

const DAILY_XP_CURVE: readonly (readonly [number, number])[] = [
  [0, 20], [20, 50], [40, 95], [50, 120], [60, 150], [70, 175], [80, 205], [90, 235], [100, 265],
]

const WEEKLY_XP_CURVE: readonly (readonly [number, number])[] = [
  [0, 85], [20, 175], [40, 320], [50, 420], [60, 520], [70, 610], [80, 690], [90, 755], [100, 790],
]

function lowestAccuracy(reaches: (accuracy: number) => boolean): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (reaches(mid)) hi = mid
    else lo = mid
  }
  return (lo + hi) / 2
}

export function accuracyForNormalized(normalized: number): number {
  if (normalized <= 0) return 0
  if (normalized >= 1) return 1
  return lowestAccuracy((accuracy) => normalizedAp(accuracy) >= normalized)
}

export function accuracyBeforeGain(accuracy: number, complexity: number, xpGained: number): number {
  return lowestAccuracy((before) => improvementXp(accuracy, before, complexity) <= xpGained)
}

function normalizedFor(rawAp: number, complexity: number): number {
  const denom = (complexity - CURVE_SHIFT) * CURVE_SCALE
  return denom <= 0 ? 0 : rawAp / denom
}

export const NORM_AP_MIN = 0.3
export const NORM_AP_MAX = 0.95
const REALISTIC_ACC_CAP = 0.995
const ACC_CEILING = 0.9995
const EXTREME_BOOST = 1.35

export function bandMultiplier({ bands }: MissionTemplate, band: MissionBand): number {
  return band === 'extreme' ? bands[2] * EXTREME_BOOST : bands[BANDS.indexOf(band)]
}

interface ComplexityRange {
  min: number
  max: number
}

export function complexityRange(target: number): ComplexityRange | null {
  if (target <= 0) return null
  return {
    min: target / (NORM_AP_MAX * CURVE_SCALE) + CURVE_SHIFT,
    max: target / (NORM_AP_MIN * CURVE_SCALE) + CURVE_SHIFT,
  }
}

function maxRealisticRawAp(complexity: number): number {
  return normalizedAp(REALISTIC_ACC_CAP) * (complexity - CURVE_SHIFT) * CURVE_SCALE
}

export function targetAccuracy(targetRawAp: number, complexity: number, peakRawAp: number | null): number {
  const normalized = normalizedFor(targetRawAp, complexity)
  const acc = accuracyForNormalized(normalized)
  const clamp = peakAccuracyClamp(peakRawAp, complexity)
  return Math.min(acc, clamp, ACC_CEILING)
}

function peakAccuracyClamp(peakRawAp: number | null, complexity: number): number {
  if (!peakRawAp || peakRawAp <= 0) return ACC_CEILING
  const normalized = Math.min(normalizedFor(peakRawAp, complexity), 1)
  return Math.min(accuracyForNormalized(normalized) + 0.005, ACC_CEILING)
}

const LIFT_STEP: Record<MissionBand, number> = { easy: 0.015, medium: 0.03, hard: 0.055, extreme: 0.09 }
const LIFT_HEADROOM: Record<MissionBand, number> = { easy: 0.15, medium: 0.3, hard: 0.5, extreme: 0.75 }

export function bandLiftedFloorAp(existingAp: number, complexity: number, band: MissionBand): number {
  const existingNormalized = normalizedFor(existingAp, complexity)
  if (existingNormalized <= 0) return existingAp + 1
  const headroom = Math.max(0, 1 - existingNormalized)
  const step = Math.min(LIFT_STEP[band], headroom * LIFT_HEADROOM[band])
  return (existingNormalized + step) * (complexity - CURVE_SHIFT) * CURVE_SCALE
}

export const SKILL_FLOOR_FRACTION: Record<MissionBand, number> = {
  easy: 0.935, medium: 0.95, hard: 0.965, extreme: 0.975,
}

export const TOP_AP_CAP_FACTOR: Record<MissionBand, number> = {
  easy: 0.96, medium: 0.97, hard: 0.98, extreme: 1.005,
}

export const MAP_WR_FLOOR: Record<MissionBand, number> = {
  easy: 0.8, medium: 0.86, hard: 0.9, extreme: 0.94,
}

function applySkillAwareTopApNerf(baseCap: number, skillLevel: number): number {
  if (baseCap <= 0 || skillLevel >= 70) return baseCap
  const t = (70 - Math.max(0, skillLevel)) / 70
  const smoothstep = t * t * (3 - 2 * t)
  return baseCap * (1 - smoothstep * 0.07)
}

export function topApCeiling(band: MissionBand, topAp: number, skillLevel: number): number | null {
  if (topAp <= 0) return null
  const baseCap = topAp * TOP_AP_CAP_FACTOR[band]
  return band === 'extreme' ? baseCap : applySkillAwareTopApNerf(baseCap, skillLevel)
}

export function capAtTopAp(target: number, band: MissionBand, topAp: number, skillLevel: number): number {
  const ceiling = topApCeiling(band, topAp, skillLevel)
  return ceiling === null ? target : Math.min(target, ceiling)
}

export const ANCHOR_FRACTION: Record<MissionBand, number> = {
  easy: 0.10, medium: 0.30, hard: 0.55, extreme: 0.85,
}

export function skillAnchor(
  threshold: number,
  band: MissionBand,
  topAp: number,
  skillLevel: number,
): number {
  const ceiling = topApCeiling(band, topAp, skillLevel)
  if (ceiling === null) return threshold
  return Math.min(ceiling, threshold + Math.max(0, ceiling - threshold) * ANCHOR_FRACTION[band])
}

export function realisticCeilingFraction(band: MissionBand, skillLevel: number): number {
  const skill = clamp(skillLevel, 0, 100)
  const adj = Math.max(0, (skill - 50) / 50)
  switch (band) {
    case 'easy': return 0.75 + adj * 0.1
    case 'medium': return 0.82 + adj * 0.1
    case 'hard': return 0.88 + adj * 0.08
    case 'extreme': return 0.94 + adj * 0.08
  }
}

export function capAtMapCeiling(
  target: number,
  complexity: number,
  band: MissionBand,
  skillLevel: number,
  mapWr: number,
): number {
  const fraction = realisticCeilingFraction(band, skillLevel)
  if (mapWr > 0) return Math.min(target, mapWr * fraction)
  const fallback = maxRealisticRawAp(complexity)
  return fallback > 0 ? Math.min(target, fallback * fraction) : target
}

const WR_DENSITY_THRESHOLD = 0.85
const WR_DENSITY_SLOPE = 0.4
const CLIMB_GAP_THRESHOLD = 0.03
const CLIMB_GAP_SLOPE = 0.7
const DAMPEN_FLOOR = 0.9

export function densityDampener(
  target: number,
  band: MissionBand,
  mapWr: number,
  userCurrentAp: number | null,
): number {
  if (target <= 0 || (band !== 'hard' && band !== 'extreme') || mapWr <= 0) return target
  const targetRatio = target / mapWr
  if (targetRatio <= WR_DENSITY_THRESHOLD) return target
  let dampen: number
  if (userCurrentAp && userCurrentAp > 0) {
    const climbGap = targetRatio - userCurrentAp / mapWr
    if (climbGap <= CLIMB_GAP_THRESHOLD) return target
    dampen = 1 - (climbGap - CLIMB_GAP_THRESHOLD) * CLIMB_GAP_SLOPE
  } else {
    dampen = 1 - (targetRatio - WR_DENSITY_THRESHOLD) * WR_DENSITY_SLOPE
  }
  return target * Math.max(DAMPEN_FLOOR, dampen)
}

const MAP_BLEND_WEIGHT = 0.7
const SKILL_BLEND_WEIGHT = 0.3

export function blendSkillAndMap(skillAnchored: number, mapTarget: number | null): number {
  if (mapTarget === null) return skillAnchored
  return mapTarget * MAP_BLEND_WEIGHT + skillAnchored * SKILL_BLEND_WEIGHT
}

export interface LeaderboardEntry {
  ap: number
  skillLevel: number | null
  name: string
  userId: string
  accuracy: number
  streak115: number
}

function naturalRankFor(
  leaderboardDesc: LeaderboardEntry[],
  userSkill: number,
  userExistingAp: number | null,
): number {
  if (userExistingAp && userExistingAp > 0) {
    for (let i = 0; i < leaderboardDesc.length; i++) {
      if (leaderboardDesc[i].ap <= userExistingAp) return i
    }
    return leaderboardDesc.length
  }
  for (let i = 0; i < leaderboardDesc.length; i++) {
    const skill = leaderboardDesc[i].skillLevel
    if (skill !== null && skill <= userSkill) return i
  }
  return leaderboardDesc.length
}

function rankShiftFor(band: MissionBand, naturalIdx: number): number {
  switch (band) {
    case 'easy': return Math.max(1, Math.round(naturalIdx * 0.1))
    case 'medium': return 0
    case 'hard': return -Math.max(2, Math.round(naturalIdx * 0.3))
    case 'extreme': return -Math.max(3, Math.round(naturalIdx * 0.5))
  }
}

export function mapAwareTarget(
  leaderboardDesc: LeaderboardEntry[],
  userSkill: number,
  userExistingAp: number | null,
  band: MissionBand,
): { target: number; naturalIdx: number; targetIdx: number } | null {
  if (!leaderboardDesc.length) return null
  const naturalIdx = naturalRankFor(leaderboardDesc, userSkill, userExistingAp)
  const targetIdx = Math.max(
    0,
    Math.min(leaderboardDesc.length - 1, naturalIdx + rankShiftFor(band, naturalIdx)),
  )
  return { target: leaderboardDesc[targetIdx].ap, naturalIdx, targetIdx }
}

export function minMeaningfulTarget(band: MissionBand, topAp: number, skillAnchored: number): number {
  const highBand = band === 'hard' || band === 'extreme'
  if (highBand && topAp > 0) return topAp * 0.7
  return skillAnchored * 0.8
}

export function comebackBand(rawApForOneGain: number): MissionBand {
  if (rawApForOneGain >= 950) return 'hard'
  if (rawApForOneGain >= 600) return 'medium'
  return 'easy'
}

export function bandFromShareBeaten(share: number): MissionBand {
  if (share >= 0.9) return 'extreme'
  if (share >= 0.8) return 'hard'
  return share >= 0.4 ? 'medium' : 'easy'
}

export function bandFromWeightedRatio(weighted: number, maxWeighted: number): MissionBand {
  if (maxWeighted <= 0) return 'medium'
  const ratio = weighted / maxWeighted
  if (ratio >= 0.8) return 'extreme'
  if (ratio >= 0.4) return 'hard'
  if (ratio >= 0.1) return 'medium'
  return 'easy'
}

export function blendBands(assigned: MissionBand, derived: MissionBand): MissionBand {
  const idx = Math.round(0.6 * BANDS.indexOf(assigned) + 0.4 * BANDS.indexOf(derived))
  return BANDS[clamp(idx, 0, BANDS.length - 1)]
}

export const SNIPE_BAND_FRACTION: Record<MissionBand, number> = {
  easy: 0.93, medium: 0.95, hard: 0.97, extreme: 0.985,
}

export const SNIPE_SLACK: Record<MissionBand, number> = {
  easy: 1.0, medium: 1.01, hard: 1.03, extreme: 1.04,
}

export const SNIPE_FLOOR_FRACTION: Record<MissionBand, number> = {
  easy: 0.95, medium: 0.97, hard: 0.99, extreme: 1.01,
}

export const SNIPE_MAX_SKILL_DISTANCE: Record<MissionBand, number> = {
  easy: 5, medium: 8, hard: 12, extreme: 18,
}

const SNIPE_BOOST_DIVISOR = 500
const SNIPE_BOOST_CAP = 0.5

export function snipeBoost(snipeDistance: number): number {
  return 1 + Math.min(snipeDistance / SNIPE_BOOST_DIVISOR, SNIPE_BOOST_CAP)
}

const FRESH_PB_DAYS = 180
const FRESH_PB_BOOST = 0.3
const AGED_PB_DAYS = 365
const AGED_PB_LIFT = 0.2

export function pbFreshnessBoost(days: number): number {
  return 1 + clamp01((FRESH_PB_DAYS - days) / FRESH_PB_DAYS) * FRESH_PB_BOOST
}

export function ageAdjustedAp(ap: number, days: number, topAp: number): number {
  return ap + Math.max(topAp - ap, 0) * clamp01(days / AGED_PB_DAYS) * AGED_PB_LIFT
}

export function baseXp({ slot }: MissionTemplate, skillLevel: number): number {
  return interpolatePoints(slot === 'weekly' ? WEEKLY_XP_CURVE : DAILY_XP_CURVE, skillLevel)
}

export const BAND_WEIGHTS: Record<MissionBand, number> = {
  easy: 30, medium: 40, hard: 25, extreme: 5,
}

const ROLLOVER_MS = 4 * HOUR_MS
const EPOCH_WEEKDAY = 3
const MIN_ACTIVE_CYCLES = 2

export const PACE_SHARE: Record<MissionBand, number> = {
  easy: 0.5, medium: 0.8, hard: 1.3, extreme: 2,
}

function paceWindow(weekly: boolean): { until: number; cycleMs: number; cycles: number } {
  const day = Math.floor((Date.now() - ROLLOVER_MS) / DAY_MS)
  const start = weekly ? day - mod(day + EPOCH_WEEKDAY, 7) : day
  return { until: start * DAY_MS + ROLLOVER_MS, cycleMs: (weekly ? 7 : 1) * DAY_MS, cycles: weekly ? 4 : 30 }
}

function groupByCycle<T>(items: T[], cyclesAgo: (item: T) => number, cycles: number): T[][] {
  const grouped: T[][] = Array.from({ length: cycles }, () => [])
  for (const item of items) grouped[Math.floor(cyclesAgo(item))]?.push(item)
  return grouped
}

export function byCycle<T extends { date: string }>(items: T[], weekly: boolean): T[][] {
  const { until, cycleMs, cycles } = paceWindow(weekly)
  return groupByCycle(items, ({ date }) => (until - Date.parse(date)) / cycleMs, cycles)
}

export function usualOf(activeAscending: number[]): number | null {
  const n = activeAscending.length
  if (n < MIN_ACTIVE_CYCLES) return null
  return (activeAscending[(n - 1) >> 1] + activeAscending[n >> 1]) / 2
}

export const WEEKS_BACK = 12
export const MIN_CYCLES_BACK = 3

export function activeCycles<T>(items: T[], dateOf: (item: T) => string, cycleDays: number, cycles: number): T[][] {
  return groupByCycle(items, (item) => daysSince(dateOf(item)) / cycleDays, cycles).filter((cycle) => cycle.length)
}

export function reachedIndex(share: number, cycles: number): number {
  return Math.ceil(cycles * share) - 1
}

export const TOP_TIER_SKILL = 90

export function streakTargetFor(band: MissionBand, reference: number, topTier: boolean): number {
  switch (band) {
    case 'easy': return Math.round(reference * 0.5)
    case 'medium': return Math.round(reference * 0.7)
    case 'hard': return topTier ? reference : Math.round(reference * 0.9)
    case 'extreme': return topTier ? reference + 1 : reference
  }
}

const STREAK_COMPLEXITY_MIN = 1
const STREAK_COMPLEXITY_MAX = 15
const STREAK_COMPLEXITY_BAND_SIZE = 3

function complexityBandIndex(complexity: number): number {
  const count = Math.ceil((STREAK_COMPLEXITY_MAX - STREAK_COMPLEXITY_MIN) / STREAK_COMPLEXITY_BAND_SIZE)
  return clamp(Math.floor((complexity - STREAK_COMPLEXITY_MIN) / STREAK_COMPLEXITY_BAND_SIZE), 0, count - 1)
}

export function unprovenStreakFactor(complexity: number): number {
  return 0.95 - complexityBandIndex(complexity) * 0.15
}

export function complexityBand(complexity: number): [number, number] {
  const lo = STREAK_COMPLEXITY_MIN + STREAK_COMPLEXITY_BAND_SIZE * complexityBandIndex(complexity)
  return [lo, lo + STREAK_COMPLEXITY_BAND_SIZE]
}

const REFERENCE_DEPTH = 0.3
const MIN_DEPTH_INDEX = 4

export function referenceIndex(size: number): number {
  return Math.min(
    size - 1,
    Math.max(Math.round((size - 1) * REFERENCE_DEPTH), Math.min(MIN_DEPTH_INDEX, size - 1)),
  )
}

export const COMPLEXITY_CAP_MULTIPLIER: Record<MissionBand, number> = {
  easy: 1.03, medium: 1.06, hard: 1.1, extreme: 1.15,
}

const COMPLEXITY_SAMPLE_SIZE = 20
const COMPLEXITY_MIN_SAMPLE = 5

interface ComplexityScore {
  ap: number
  complexity: number | null
}

function normalizedSample(
  scores: ComplexityScore[],
  inBand: (complexity: number) => boolean,
): number | null {
  const top = scores
    .filter((s) => s.ap > 0 && s.complexity !== null && s.complexity > CURVE_SHIFT && inBand(s.complexity))
    .map((s) => normalizedFor(s.ap, s.complexity as number))
    .sort((a, b) => b - a)
    .slice(0, COMPLEXITY_SAMPLE_SIZE)
  return top.length < COMPLEXITY_MIN_SAMPLE ? null : top[referenceIndex(top.length)]
}

export function representativeNormalizedAp(
  scores: ComplexityScore[],
  complexity: number,
): { value: number; fromBand: boolean } | null {
  const [lo, hi] = complexityBand(complexity)
  const banded = normalizedSample(scores, (c) => c >= lo && c < hi)
  if (banded !== null) return { value: banded, fromBand: true }
  const anywhere = normalizedSample(scores, () => true)
  return anywhere === null ? null : { value: anywhere, fromBand: false }
}

export function capAtComplexityCeiling(
  target: number,
  complexity: number,
  band: MissionBand,
  representative: number | null,
): number {
  if (representative === null || representative <= 0) return target
  const ceiling = representative * (complexity - CURVE_SHIFT) * CURVE_SCALE * COMPLEXITY_CAP_MULTIPLIER[band]
  return Math.min(target, ceiling)
}

export function mapStreakReference(topStreaks: number[], fallback: number): number {
  if (!topStreaks.length) return fallback
  const max = topStreaks[0]
  const avg = topStreaks.reduce((sum, v) => sum + v, 0) / topStreaks.length
  return Math.max(2, Math.round(0.6 * avg + 0.4 * max))
}

const SKILL_GAP_FLOOR = 10
const SKILL_GAP_HIGH = 25
const SKILL_GAP_MAX = 40
const THRESHOLD_LIFT = [0.4, 0.65, 0.85]
const SKILL_LIFT = [0.18, 0.3, 0.45]

export interface CategorySkill {
  categoryCode: string
  categoryName: string
  skillLevel: number
  rawApForOneGain: number
  topAp: number
  rankedPlays: number
}

function liftFraction(target: CategorySkill, best: CategorySkill, lifts: number[]): number {
  const gap = best.skillLevel - target.skillLevel
  if (gap < SKILL_GAP_FLOOR) return 0
  const playRatio = target.rankedPlays / best.rankedPlays
  if (playRatio >= 1) return 0
  return lifts[gap >= SKILL_GAP_MAX ? 2 : gap >= SKILL_GAP_HIGH ? 1 : 0] * Math.max(0.3, 1 - playRatio * 0.7)
}

function bestOther(target: CategorySkill, all: CategorySkill[]): CategorySkill | undefined {
  return all
    .filter((skill) => skill.categoryCode !== target.categoryCode)
    .sort((a, b) => b.skillLevel - a.skillLevel)[0]
}

export function liftedThreshold(target: CategorySkill, all: CategorySkill[]): { threshold: number; fromCategory: string | null } {
  const best = bestOther(target, all)
  const fraction = best ? liftFraction(target, best, THRESHOLD_LIFT) : 0
  if (!best || !fraction || best.rawApForOneGain <= target.rawApForOneGain) {
    return { threshold: target.rawApForOneGain, fromCategory: null }
  }
  return {
    threshold: target.rawApForOneGain + (best.rawApForOneGain - target.rawApForOneGain) * fraction,
    fromCategory: best.categoryName,
  }
}

export function liftedSkillLevel(target: CategorySkill, all: CategorySkill[]): number {
  const best = bestOther(target, all)
  return best
    ? target.skillLevel + (best.skillLevel - target.skillLevel) * liftFraction(target, best, SKILL_LIFT)
    : target.skillLevel
}

export function weightedPick<T extends { weight: number }>(items: T[]): T {
  let left = Math.random() * items.reduce((sum, item) => sum + item.weight, 0)
  return items.find((item) => (left -= item.weight) < 0) as T
}

export function rolledBand(): MissionBand {
  return weightedPick(BANDS.map((band) => ({ band, weight: BAND_WEIGHTS[band] }))).band
}
