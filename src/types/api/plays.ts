import type { MapDifficultyRef } from './common'
import type { ModifierResponse } from './modifiers'
import type { PaginationParams } from '../pagination'

export type PlayEndType = 'completed' | 'restarted' | 'quit' | 'failed'

export interface PlayResponse {
  endedAt: string
  map: MapDifficultyRef
  endType?: PlayEndType
  scored: boolean
  accuracy?: number
  scoreNoMods?: number
  maxCombo?: number
  streak115?: number
  notesPlayed: number
  mapNotes: number
  misses: number
  badCuts: number
  bombHits: number
  wallHits?: number
  pauses?: number
  finishedTime?: number
  leftCut?: number
  rightCut?: number
  leftOffset?: number
  rightOffset?: number
  modifiers: ModifierResponse[]
  hasReplay: boolean
}

export interface PlayListParams extends PaginationParams {
  mapDifficultyId?: string
}

export interface PlaySwing {
  offset: number
  angle?: number
  preSwingAngle: number
  postSwingAngle: number
  timing: number
  speed: number
}

export interface PlayCell {
  hand: number
  x: number
  y: number
  direction: number
  hits: number
  misses: number
  badCuts: number
  pre: number
  center: number
  post: number
  swing?: PlaySwing
}

export interface PlayNote {
  beat: number
  time?: number
  hand: number
  x: number
  y: number
  direction: number
  type: 'normal' | 'miss' | 'badCut'
  pre?: number
  center?: number
  post?: number
  swing?: PlaySwing
}

export interface PlayTimeline {
  points: { second: number; accuracy?: number; left?: number; right?: number }[]
  misses: number[]
  badCuts: number[]
  bombHits: number[]
  wallHits?: number[]
  pauses?: { time: number; duration: number }[]
}

export interface PlayCutCount {
  points: number
  left: number
  right: number
  streak?: number
}

export interface PlayDetailResponse {
  play: PlayResponse
  cells: PlayCell[]
  cuts: PlayCutCount[]
  timeline?: PlayTimeline
}

export interface PlayPeers {
  accuracy: number
  players: number
  beaten: number
}

export interface PlayClip {
  note: number
  from: number
  to: number
}

export interface PlayFinding {
  id: string
  kind: 'problem' | 'praise'
  tip: string
  hand?: number
  text: string
  try?: string
  cost: number
  accuracy?: number
  peers?: PlayPeers
  notes: number[]
  worst?: PlayClip[]
  best?: PlayClip
}

export interface PlaySection {
  from: number
  to: number
  firstNote: number
  lastNote: number
  accuracy?: number
  missed: number
  difficulty?: number
  peers?: PlayPeers
  findings: string[]
}

export interface PlayCoachingResponse {
  top: string[]
  sections: PlaySection[]
  findings: PlayFinding[]
}
