import type { ScoreRowField } from '@/types/api/settings'
import type { TableColumn } from '@/types/display'

export const SCORE_ROW_FIELD_LABELS: Record<ScoreRowField, string> = {
  difficulty: 'Difficulty',
  accuracy: 'Accuracy',
  ap: 'AP',
  weighted_ap: 'Weighted AP',
  complexity: 'Complexity',
  category: 'Category',
  streak_115: '115 streak',
  max_streak_115: 'Max 115 streak',
  pauses: 'Pauses',
  play_count: 'Play count',
  last_played_at: 'Last played',
  date: 'Date',
}

export const ALL_SCORE_ROW_FIELDS = Object.keys(SCORE_ROW_FIELD_LABELS) as ScoreRowField[]

export const DEFAULT_SCORE_ROW_FIELDS: ScoreRowField[] = [
  'difficulty',
  'accuracy',
  'ap',
  'weighted_ap',
  'complexity',
  'category',
  'streak_115',
  'date',
]

const FIELD_SET = new Set<string>(ALL_SCORE_ROW_FIELDS)

export function sanitizeScoreRowFields(raw: unknown): ScoreRowField[] {
  if (!Array.isArray(raw)) return [...DEFAULT_SCORE_ROW_FIELDS]
  const seen = new Set<string>()
  const out: ScoreRowField[] = []
  for (const entry of raw) {
    if (typeof entry !== 'string' || !FIELD_SET.has(entry) || seen.has(entry)) continue
    seen.add(entry)
    out.push(entry as ScoreRowField)
  }
  return out
}

export function orderWithHiddenFields(visible: ScoreRowField[]): ScoreRowField[] {
  const out = [...visible]
  for (const field of ALL_SCORE_ROW_FIELDS) {
    if (out.includes(field)) continue
    const rank = ALL_SCORE_ROW_FIELDS.indexOf(field)
    const before = out.findIndex((f) => ALL_SCORE_ROW_FIELDS.indexOf(f) > rank)
    out.splice(before === -1 ? out.length : before, 0, field)
  }
  return out
}

export interface ScoreColumnLayout {
  leading?: TableColumn[]
  fields: Partial<Record<ScoreRowField, TableColumn | null>>
  trailing?: TableColumn[]
}

export function buildScoreColumns(
  order: ScoreRowField[],
  layout: ScoreColumnLayout,
): TableColumn[] {
  const configured = order
    .map((field) => layout.fields[field])
    .filter((col): col is TableColumn => !!col)
  return [...(layout.leading ?? []), ...configured, ...(layout.trailing ?? [])]
}

export const SCORE_FIELD_COLUMNS = {
  accuracy: { key: 'accuracy', label: 'Acc', sortLabel: 'Accuracy', sortable: true, align: 'right', mono: true, width: '118px' },
  weighted_ap: { key: 'weighted', label: 'Weighted', sortLabel: 'Weighted AP', sortRank: 0, sortable: true, align: 'right', mono: true, width: '118px' },
  streak_115: { key: 'streak115', label: '115s', sortLabel: '115 streak', sortable: true, align: 'right', mono: true, width: '64px' },
  max_streak_115: { key: 'maxStreak115', label: 'Max', sortLabel: 'Max 115 streak', sortable: true, align: 'right', mono: true, width: '64px' },
  pauses: { key: 'pauses', label: 'Pauses', sortable: true, align: 'right', mono: true, width: '84px' },
  play_count: { key: 'playCount', label: 'Plays', sortable: true, align: 'right', mono: true, width: '76px' },
  last_played_at: { key: 'lastPlayedAt', label: 'Played', sortLabel: 'Last played', sortable: true, align: 'right', width: '84px' },
  date: { key: 'date', label: 'Date', sortRank: 1, sortable: true, align: 'right', width: '84px' },
} satisfies Partial<Record<ScoreRowField, TableColumn>>
