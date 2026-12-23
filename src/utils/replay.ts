import type { ReplayService } from '@/types/api/settings'
import chroViewerIcon from '@/assets/chroviewer.svg'

const REPLAY_ICON: Record<ReplayService, string> = {
  beatleader: 'https://beatleader.com/assets/bs-pepe.gif',
  beatleader_replayer: 'https://replayer.beatleader.com/assets/img/favicon-96x96.png',
  arcviewer: 'https://beatleader.com/assets/ArcViewerIcon.webp',
  chroviewer: chroViewerIcon,
}

const REPLAY_NAME: Record<ReplayService, string> = {
  beatleader: 'BL Classic',
  beatleader_replayer: 'BL Replayer',
  arcviewer: 'ArcViewer',
  chroviewer: 'ChroViewer',
}

const PROVIDER_ORDER: ReplayService[] = ['beatleader', 'beatleader_replayer', 'arcviewer', 'chroviewer']

export const REPLAY_SERVICE_OPTIONS = PROVIDER_ORDER.map((value) => ({ value, label: REPLAY_NAME[value] }))

export const BL_REPLAYER_ORIGIN = 'https://replayer.beatleader.com'

export interface ReplaySource {
  blScoreId?: number | null
  ssScoreId?: number | null
  ownPlay?: { userId: string; endedAt: string }
}

export interface ResolvedReplay {
  url: string
  label: string
  name: string
  icon: string
  provider: ReplayService
}

function ownFileUrl({ userId, endedAt }: NonNullable<ReplaySource['ownPlay']>, file: 'dat' | 'tarf'): string {
  const url = new URL(`${import.meta.env.VITE_API_BASE}/users/${userId}/plays/${endedAt}/replay.${file}`, window.location.origin)
  return encodeURIComponent(url.href)
}

export function beatLeaderReplayUrl(blScoreId: number | null | undefined): string | null {
  return blScoreId == null ? null : `https://replay.beatleader.com/?scoreId=${blScoreId}`
}

function beatLeaderReplayerUrl(src: ReplaySource): string | null {
  if (src.ownPlay) return `${BL_REPLAYER_ORIGIN}/?link=${ownFileUrl(src.ownPlay, 'tarf')}&autoplay=true`
  return src.blScoreId == null ? null : `${BL_REPLAYER_ORIGIN}/?scoreId=${src.blScoreId}`
}

export function arcViewerReplayUrl(blScoreId: number | null | undefined): string | null {
  return blScoreId == null ? null : `https://allpoland.github.io/ArcViewer/?scoreID=${blScoreId}`
}

export function chroViewerReplayUrl(src: ReplaySource): string | null {
  if (src.ownPlay) return `https://chroviewer.com/?replayUrl=${ownFileUrl(src.ownPlay, 'dat')}&autoplay=true`
  if (src.ssScoreId != null) return `https://chroviewer.com/?scoreId=${src.ssScoreId}`
  if (src.blScoreId != null) return `https://chroviewer.com/?scoreIdBL=${src.blScoreId}`
  return null
}

function providerUrl(src: ReplaySource, provider: ReplayService): string | null {
  switch (provider) {
    case 'beatleader': return beatLeaderReplayUrl(src.blScoreId)
    case 'beatleader_replayer': return beatLeaderReplayerUrl(src)
    case 'arcviewer': return arcViewerReplayUrl(src.blScoreId)
    case 'chroviewer': return chroViewerReplayUrl(src)
  }
}

function describe(url: string, provider: ReplayService): ResolvedReplay {
  return {
    url,
    label: `Watch in ${REPLAY_NAME[provider]}`,
    name: REPLAY_NAME[provider],
    icon: REPLAY_ICON[provider],
    provider,
  }
}

export function resolveReplayChain(
  src: ReplaySource,
  primary: ReplayService,
  fallback?: ReplayService | null,
): ResolvedReplay[] {
  const ordered: ReplayService[] = [primary]
  if (fallback && fallback !== primary) ordered.push(fallback)
  for (const provider of PROVIDER_ORDER) {
    if (!ordered.includes(provider)) ordered.push(provider)
  }
  const out: ResolvedReplay[] = []
  for (const provider of ordered) {
    const url = providerUrl(src, provider)
    if (url) out.push(describe(url, provider))
  }
  return out
}

export function resolveReplay(
  src: ReplaySource,
  primary: ReplayService,
  fallback?: ReplayService | null,
): ResolvedReplay | null {
  return resolveReplayChain(src, primary, fallback)[0] ?? null
}

export function isEmbeddable({ provider }: ResolvedReplay): boolean {
  return provider === 'beatleader_replayer' || provider === 'chroviewer'
}

export function replayFrom({ url, provider }: ResolvedReplay, seconds: number): string {
  if (!seconds) return url
  return `${url}&time=${Math.floor(provider === 'chroviewer' ? seconds : seconds * 1000)}`
}

export function openReplay(chain: ResolvedReplay[]): void {
  for (const replay of chain.slice(0, 2)) {
    if (window.open(replay.url, '_blank', 'noopener,noreferrer')) return
  }
}
