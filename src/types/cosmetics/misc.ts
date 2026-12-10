import type { AssetSet, VisualEffect } from './common'

export interface BadgeValue {
  asset: AssetSet
  tint?: string
  effects?: VisualEffect[]
}

export interface DownloadableFileValue {
  file: string
}
