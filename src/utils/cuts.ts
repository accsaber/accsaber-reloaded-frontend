import type { PlayNote } from '@/types/api/plays'

export const BEST_CUT = 115

export function cutPoints({ pre = 0, center = 0, post = 0 }: PlayNote): number {
  return pre + center + post
}
