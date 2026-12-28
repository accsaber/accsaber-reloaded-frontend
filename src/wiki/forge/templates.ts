import type { MissionType } from '@/types/api/missions'

export type ForgeMissionType = Exclude<
  MissionType,
  | 'STREAK_SUM_N'
  | 'SNIPE_RIVAL_ANY_MAP'
  | 'AP_GAIN_OVERALL'
  | 'PB_ABOVE_THRESHOLD'
  | 'PB_RANKED_BEFORE_N'
  | 'CAMPAIGN_COMPLETE_N'
  | 'MISSIONS_COMPLETE_N'
  | 'DISTINCT_MAPS_N'
  | 'SNIPE_CLANMATE_ANY_MAP'
  | 'MEMBERS_PLAY_MAP_N'
>

export type ForgeSlot = 'first' | 'second' | 'weekly'

export interface MissionTemplate {
  code: string
  name: string
  hint: string
  description: string
  type: ForgeMissionType
  slot: ForgeSlot
  weight: number
  xpMultiplier: number
  bands: [easy: number, medium: number, hard: number]
  counts?: [min: number, max: number]
  days?: number
  section?: 'first' | 'last' | 'whole' | 'worst'
  popular?: boolean
  clanmate?: boolean
}

const STALE_DESCRIPTION = "Get {count} score{s} of {threshold}+ AP on {category} maps you haven't PB'd in {days} days, new maps count too."

export const TEMPLATES: MissionTemplate[] = [
  { code: 'daily_play_n', name: 'Daily Player', hint: 'play maps in a category', description: 'Play {count} ranked maps in {category}.', type: 'PLAY_N_MAPS', slot: 'first', weight: 40, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [2, 40] },
  { code: 'daily_play_n_any', name: 'Daily Mileage', hint: 'play any ranked maps', description: 'Play {count} ranked maps.', type: 'PLAY_N_MAPS', slot: 'first', weight: 40, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [2, 40] },
  { code: 'daily_set_scores', name: 'Daily Run', hint: 'set new scores', description: 'Set {count} new score{s}.', type: 'SCORES_N', slot: 'first', weight: 100, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [1, 20] },
  { code: 'daily_xp_window', name: 'Daily XP Goal', hint: 'earn XP', description: 'Earn {xp} XP from any source.', type: 'XP_IN_WINDOW', slot: 'first', weight: 80, xpMultiplier: 1, bands: [0.5, 0.75, 1.1] },
  { code: 'daily_no_pause', name: 'No Breaks', hint: 'no pausing', description: 'Complete {count} maps without pausing.', type: 'NO_PAUSE_N', slot: 'first', weight: 40, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [2, 40] },
  { code: 'daily_no_restart', name: 'One Go', hint: 'no restarting or quitting', description: 'Complete {count} maps in a row without restarting or quitting.', type: 'NO_RESTART_STREAK_N', slot: 'first', weight: 40, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [2, 40] },
  { code: 'daily_map_of_the_day', name: "Today's Pick", hint: 'the map of the day', description: "Finish the map of the day, today it's {map}.", type: 'PLAY_SPECIFIC_MAP', slot: 'first', weight: 40, xpMultiplier: 0.8, bands: [0.92, 1, 1.08] },
  { code: 'daily_batch_play', name: 'Fresh Batch', hint: 'maps from the latest batch', description: 'Complete {count} map{s} from the latest batch.', type: 'BATCH_PLAY_N', slot: 'second', weight: 30, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [1, 5] },
  { code: 'daily_acc_on_map', name: 'Sharpen Your Acc', hint: 'an accuracy on a map', description: 'Hit {acc}+ accuracy on {map}.', type: 'ACC_ON_MAP', slot: 'second', weight: 15, xpMultiplier: 1.6, bands: [0.92, 1, 1.08] },
  { code: 'daily_ap_on_map', name: 'Earn the AP', hint: 'an AP on a map', description: 'Score {ap}+ AP on {map}.', type: 'AP_ON_MAP', slot: 'second', weight: 15, xpMultiplier: 1.6, bands: [0.92, 1, 1.08] },
  { code: 'daily_pb_specific', name: 'Beat Your Best', hint: 'a PB on a map', description: 'Set a personal best on {map}.', type: 'PB_SPECIFIC_MAP', slot: 'second', weight: 13, xpMultiplier: 1.6, bands: [0.95, 1.02, 1.1] },
  { code: 'daily_snipe', name: 'Take Their Score', hint: 'snipe a player on a map', description: "Beat {player}'s score on {map}.", type: 'SNIPE_PLAYER_ON_MAP', slot: 'second', weight: 11, xpMultiplier: 1.45, bands: [0.9, 1.05, 1.2] },
  { code: 'daily_take_back', name: 'Take It Back', hint: 'someone who just sniped you', description: '{player} sniped you on {map} this week, take it back!', type: 'SNIPE_PLAYER_ON_MAP', slot: 'second', weight: 6, xpMultiplier: 1.45, bands: [0.9, 1.05, 1.2], days: 7 },
  { code: 'daily_pass_clanmate', name: 'Friendly Fire', hint: 'snipe a clanmate', description: 'Snipe your clanmate {player} on {count} {category} map{s}.', type: 'SNIPE_PLAYER_N_MAPS', slot: 'second', weight: 40, xpMultiplier: 1.2, bands: [0.9, 1.05, 1.2], clanmate: true },
  { code: 'daily_streak_on_map', name: 'Streak Chaser', hint: 'a 115 streak on a map', description: 'Hit a {streak}-note 115 streak on {map}.', type: 'STREAK_ON_MAP', slot: 'second', weight: 11, xpMultiplier: 1.6, bands: [0.92, 1, 1.08] },
  { code: 'daily_comeback', name: 'Comeback', hint: 'a score over a year old', description: 'Beat your old PB on {map}.', type: 'COMEBACK_PB', slot: 'second', weight: 11, xpMultiplier: 1.6, bands: [0.95, 1.02, 1.1] },
  { code: 'daily_stale_pb', name: 'Dust It Off', hint: 'maps without a PB in 30 days', description: STALE_DESCRIPTION, type: 'STALE_PB_N', slot: 'second', weight: 60, xpMultiplier: 1.2, bands: [0.9, 1, 1.15], counts: [1, 10], days: 30 },
  { code: 'daily_near_pb', name: 'Still Got It', hint: 'get close to an old PB', description: 'Get {acc} or more on {map} again.', type: 'NEAR_PB_ON_MAP', slot: 'second', weight: 10, xpMultiplier: 1.6, bands: [0.92, 1, 1.08], days: 14 },
  { code: 'daily_cuts_115', name: 'Bullseye', hint: '115 cuts in a day', description: 'Hit {count} 115s today.', type: 'CUTS_115_N', slot: 'second', weight: 50, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [1, 40] },
  { code: 'daily_playtime', name: 'Warmed Up', hint: 'minutes played in a day', description: 'Play AccSaber for {count} minutes today.', type: 'PLAYTIME_IN_WINDOW', slot: 'second', weight: 40, xpMultiplier: 1, bands: [0.92, 1, 1.08], counts: [5, 120] },
  { code: 'daily_acc_floor', name: 'Hold The Line', hint: 'never drop below an accuracy', description: "Don't drop below {acc} on {map}, counting from 8x combo.", type: 'ACC_FLOOR_ON_MAP', slot: 'second', weight: 9, xpMultiplier: 1.6, bands: [0.9, 1, 1.15] },
  { code: 'daily_half_pb', name: 'Half The Battle', hint: 'beat half of your PB', description: 'Do better than your PB on the {half} of {map}.', type: 'HALF_PB_ON_MAP', slot: 'second', weight: 7, xpMultiplier: 1.6, bands: [0.95, 1, 1.15] },
  { code: 'daily_note_group', name: 'Weak Spot', hint: 'your worst kind of note', description: 'On {map}, average {average} on {pattern}.', type: 'NOTE_GROUP_ACC_ON_MAP', slot: 'second', weight: 7, xpMultiplier: 1.6, bands: [0.9, 1, 1.15] },
  { code: 'daily_last_notes', name: 'Strong Finish', hint: 'no bad cuts at the end', description: 'Finish the last {notes} notes of {map} with nothing under {cut}.', type: 'MIN_CUT_ON_MAP', slot: 'second', weight: 7, xpMultiplier: 1.6, bands: [0.9, 1, 1.15], section: 'last' },
  { code: 'daily_first_notes', name: 'Good Start', hint: 'no bad cuts at the start', description: 'Start {map} with nothing under {cut} in the first {notes} notes, then finish it.', type: 'MIN_CUT_ON_MAP', slot: 'second', weight: 5, xpMultiplier: 1.6, bands: [0.9, 1, 1.15], section: 'first' },
  { code: 'weekly_play_n', name: 'Weekly Grinder', hint: 'play maps in a category', description: 'Play {count} ranked maps in {category}.', type: 'PLAY_N_MAPS', slot: 'weekly', weight: 1, xpMultiplier: 1, bands: [0.92, 1, 1.1], counts: [3, 35] },
  { code: 'weekly_ap_on_map', name: 'Weekly Spotlight', hint: 'an AP on a map', description: 'Score {ap}+ AP on {map}.', type: 'AP_ON_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.92, 1.05, 1.15] },
  { code: 'weekly_snipe', name: 'Weekly Snipe', hint: 'snipe a player on a map', description: "Beat {player}'s score on {map}.", type: 'SNIPE_PLAYER_ON_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.25, bands: [0.95, 1.1, 1.25] },
  { code: 'weekly_streak_n_in_category', name: 'Streak Runner', hint: '115 streaks in a category', description: 'Hit a {streak}-note 115 streak on {count} {category} map{s}.', type: 'STREAK_N_IN_CATEGORY', slot: 'weekly', weight: 1, xpMultiplier: 1.15, bands: [0.92, 1, 1.08], counts: [1, 5] },
  { code: 'weekly_stale_pb', name: 'Back Catalog', hint: 'maps without a PB in 60 days', description: STALE_DESCRIPTION, type: 'STALE_PB_N', slot: 'weekly', weight: 1, xpMultiplier: 1.2, bands: [0.95, 1.05, 1.2], counts: [1, 30], days: 60 },
  { code: 'weekly_pass_player', name: 'Catching Up', hint: 'snipe a player on a few maps', description: 'Snipe {player} on {count} {category} map{s}.', type: 'SNIPE_PLAYER_N_MAPS', slot: 'weekly', weight: 1, xpMultiplier: 1.25, bands: [0.95, 1.1, 1.25] },
  { code: 'weekly_new_top_play', name: 'New Heights', hint: 'a new top spot on a map', description: 'Get a new top {rank} score on {count} {category} map{s}.', type: 'NEW_TOP_PLAY_N', slot: 'weekly', weight: 1, xpMultiplier: 1.2, bands: [0.95, 1.05, 1.2] },
  { code: 'weekly_pb_acc_gain', name: 'Clean It Up', hint: 'improve a PB by an accuracy', description: 'Improve a {category} PB by {acc} accuracy.', type: 'PB_ACC_GAIN', slot: 'weekly', weight: 1, xpMultiplier: 1.15, bands: [0.92, 1.05, 1.15] },
  { code: 'weekly_cuts_115', name: 'Sharpshooter', hint: '115 cuts in a week', description: 'Hit {count} 115s on {category} maps this week.', type: 'CUTS_115_N', slot: 'weekly', weight: 1, xpMultiplier: 1, bands: [0.95, 1.05, 1.15], counts: [3, 35] },
  { code: 'weekly_playtime', name: 'Putting In The Hours', hint: 'minutes played in a week', description: 'Play {category} maps for {count} minutes this week.', type: 'PLAYTIME_IN_WINDOW', slot: 'weekly', weight: 1, xpMultiplier: 1, bands: [0.95, 1.05, 1.15], counts: [10, 120] },
  { code: 'weekly_popular_map', name: "Everyone's On It", hint: 'the most played map', description: 'Set a new PB on {map}, the most played {category} map of the week.', type: 'PB_SPECIFIC_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.9, 1.05, 1.2], popular: true },
  { code: 'weekly_least_played_map', name: "Nobody's On It", hint: 'the least played map', description: 'Set a new PB on {map}, the least played {category} map of the week.', type: 'PB_SPECIFIC_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.9, 1.05, 1.2], popular: false },
  { code: 'weekly_min_cut', name: 'Nothing Below', hint: 'no bad cuts in a whole map', description: 'Complete {map} with no cut below {cut}.', type: 'MIN_CUT_ON_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.92, 1.05, 1.2], section: 'whole' },
  { code: 'weekly_worst_section', name: 'The Hard Part', hint: 'no bad cuts in the hardest part', description: 'Hit nothing below {cut} on the hardest part of {map} (between {from} and {to}).', type: 'MIN_CUT_ON_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.92, 1.05, 1.2], section: 'worst' },
  { code: 'weekly_trailing_pb', name: 'Late Bloomer', hint: 'below your PB at halftime, then a PB', description: 'Be below your full PB at halftime on {map} and still beat it.', type: 'TRAILING_PB_ON_MAP', slot: 'weekly', weight: 1, xpMultiplier: 1.45, bands: [0.95, 1.05, 1.2] },
]

export function slotTemplates(slot: ForgeSlot): MissionTemplate[] {
  return TEMPLATES.filter((template) => template.slot === slot)
}

const NO_CATEGORY_DAILIES = new Set<ForgeMissionType>([
  'XP_IN_WINDOW',
  'SCORES_N',
  'NO_PAUSE_N',
  'BATCH_PLAY_N',
  'CUTS_115_N',
  'NO_RESTART_STREAK_N',
  'PLAYTIME_IN_WINDOW',
  'PLAY_SPECIFIC_MAP',
])

export function hasCategory({ code, slot, type }: MissionTemplate): boolean {
  return slot === 'weekly' || (code !== 'daily_play_n_any' && !NO_CATEGORY_DAILIES.has(type))
}
