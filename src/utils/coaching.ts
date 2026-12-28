import type { PlayFinding, PlaySection } from '@/types/api/plays'
import { formatFixed } from '@/utils/formatters'

export function coachingAccuracy({ accuracy, peers }: PlayFinding | PlaySection): string {
  const parts: string[] = []
  if (accuracy != null) parts.push(`${formatFixed(accuracy, 1)}% accuracy`)
  if (peers) parts.push(`better than ${peers.beaten} of ${peers.players} similar players (${formatFixed(peers.accuracy, 1)}% average)`)
  return parts.join(', ')
}
